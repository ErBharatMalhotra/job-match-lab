"""Conservative first-pass redaction for private evidence drafts.

This does not replace a human privacy and relevance review.
"""
import re


def recorded_tool_name(payload):
    """Return a bounded tool name without including arguments or output."""
    if payload.get('type') not in ('function_call', 'custom_tool_call'):
        return None
    name, namespace = payload.get('name'), payload.get('namespace')
    if not isinstance(name, str) or not re.fullmatch(r'[A-Za-z0-9_.:-]{1,100}', name):
        return None
    if isinstance(namespace, str) and re.fullmatch(r'[A-Za-z0-9_.:-]{1,100}', namespace):
        return namespace + '.' + name
    return name


def is_internal_message(text):
    return bool(re.match(r'\s*<(?:codex_internal_context|environment_context|skills_instructions|app-context)\b', text))


def redact_visible_text(text, private_terms=()):
    text = re.sub(r'<(environment_context|in-app-browser-context|skills_instructions|app-context)>.*?</\1>',
                  '[environment context omitted]', text, flags=re.S)
    text = re.sub(r'-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----.*?-----END (?:[A-Z ]+ )?PRIVATE KEY-----',
                  '[private key redacted]', text, flags=re.S)
    text = re.sub(r'[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}', '[email redacted]', text)
    text = re.sub(r'\b(?:sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})\b',
                  '[credential redacted]', text)
    text = re.sub(r'(?i)(\bBearer\s+)[A-Za-z0-9._~+/=-]+', r'\1[redacted]', text)
    text = re.sub(r'(?i)([?&](?:access_token|refresh_token|token|api_key|client_secret|code)=)[^&#\s]+',
                  r'\1[redacted]', text)
    text = re.sub(r'(?i)[A-Z]:[\\/]Users[\\/][^\s"<>]+', '[local path redacted]', text)
    text = re.sub(r'(?i)/(?:home|Users)/[^\s"<>]+', '[local path redacted]', text)
    text = re.sub(r'(?i)(\b(?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|password|secret)\s*[:=]\s*)[^\s,;]+',
                  r'\1[redacted]', text)
    for term in sorted((t.strip() for t in private_terms if t.strip()), key=len, reverse=True):
        text = re.sub(r'(?<!\w)' + re.escape(term) + r'(?!\w)', '[private term redacted]', text, flags=re.I)
    return text.strip()
