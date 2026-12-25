"""Preflight a private evidence PDF without printing its contents."""
import argparse
import json
import re
from pathlib import Path


MAX_BYTES = 10_000_000
REQUIRED_SECTIONS = ("Job Match Lab", "Codex Evidence Pack", "Judging guide", "Lifecycle coverage",
                     "Model and effort", "Milestone records")
PATTERNS = {
    "email": re.compile(r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}"),
    "credential": re.compile(r"\b(?:sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})\b"),
    "bearer": re.compile(r"(?i)\bBearer\s+(?!\[redacted\])[A-Za-z0-9._~+/=-]{8,}"),
    "secret_assignment": re.compile(r"(?i)\b(?:password|client[_-]?secret|api[_-]?key|access[_-]?token|refresh[_-]?token)\s*[:=]\s*(?!\[redacted\])[^\s,;]{4,}"),
    "oauth_parameter": re.compile(r"(?i)[?&](?:code|access_token|refresh_token|client_secret|api_key)=(?!\[redacted\])[^&#\s]+"),
    "private_key": re.compile(r"-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----"),
    "local_path": re.compile(r"(?i)(?:[A-Z]:[\\/]Users[\\/][^\s\"<>]+|/(?:home|Users)/[^\s\"<>]+)"),
    "internal_context": re.compile(r"</?(?:codex_internal_context|environment_context|skills_instructions|app-context)\b"),
}


def inspect_text(text, terms=()):
    findings = {name: len(pattern.findall(text)) for name, pattern in PATTERNS.items()}
    findings["private_term"] = sum(len(re.findall(r"(?<!\w)" + re.escape(term) + r"(?!\w)", text, re.I))
                                   for term in terms if term.strip())
    return {name: count for name, count in findings.items() if count}


def inspect_pdf(path, terms=()):
    from pypdf import PdfReader
    size = path.stat().st_size
    reader = PdfReader(str(path))
    if reader.is_encrypted:
        raise ValueError("Encrypted PDFs cannot be inspected.")
    findings, empty_pages, text_parts = [], [], []
    destinations = {str(key) for key in reader.named_destinations}
    internal_links, broken_links = 0, []
    for number, page in enumerate(reader.pages, 1):
        for ref in page.get('/Annots', []):
            annotation = ref.get_object()
            target = annotation.get('/Dest')
            action = annotation.get('/A')
            if target is None and action and action.get('/S') == '/GoTo':
                target = action.get('/D')
            if isinstance(target, str):
                internal_links += 1
                if target not in destinations:
                    broken_links.append(number)
        text = page.extract_text() or ""
        if not text.strip():
            empty_pages.append(number)
        text_parts.append(text)
        matches = inspect_text(text, terms)
        if matches:
            findings.append({"page": number, "categories": matches})
    metadata = inspect_text(str(reader.metadata or {}), terms)
    normalized = " ".join(" ".join(text_parts).lower().split())
    missing = [section for section in REQUIRED_SECTIONS if section.lower() not in normalized]
    return {"bytes": size, "withinLimit": size <= MAX_BYTES, "pages": len(reader.pages),
            "internalLinks": internal_links, "brokenInternalLinkPages": broken_links,
            "pageFindings": findings, "metadataFindings": metadata,
            "emptyTextPages": empty_pages, "missingSections": missing,
            "automaticChecksPassed": size <= MAX_BYTES and internal_links > 0 and not broken_links and not findings and not metadata and not empty_pages and not missing,
            "manualReviewRequired": True}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf", type=Path)
    parser.add_argument("--private-terms", type=Path, help="Private JSON array of names or identifiers to flag")
    parser.add_argument("--report", type=Path, help="Optional private report path")
    args = parser.parse_args()
    terms = json.loads(args.private_terms.read_text(encoding="utf8")) if args.private_terms else []
    if not isinstance(terms, list) or not all(isinstance(t, str) for t in terms):
        parser.error("Private terms must be a JSON array of strings.")
    result = inspect_pdf(args.pdf, terms)
    output = json.dumps(result, indent=2)
    if args.report:
        args.report.write_text(output + "\n", encoding="utf8")
    print(output)
    raise SystemExit(0 if result["automaticChecksPassed"] else 1)


if __name__ == "__main__":
    main()
