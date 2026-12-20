"""Render a private draft from reviewed evidence records. Requires reportlab."""
from pathlib import Path
from xml.sax.saxutils import escape
import json
import sys
import unicodedata

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, KeepTogether

root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / "evidence/manifest.json").read_text(encoding="utf-8"))
sessions = manifest.get("sessions", [])
if not sessions or any(not s.get("reviewedForPublic") or s.get("prompt") or s.get("rawTranscript") for s in sessions):
    raise SystemExit("Generate and review the public evidence manifest first.")
output = root / ".evidence-private/Codex-Evidence-Pack-draft.pdf"
output.parent.mkdir(exist_ok=True)
styles = getSampleStyleSheet()
styles.add(ParagraphStyle("EvidenceBody", parent=styles["BodyText"], fontSize=10, leading=15, spaceAfter=7))
styles.add(ParagraphStyle("EvidenceHeading", parent=styles["Heading2"], textColor=colors.HexColor("#5146a8"), spaceBefore=12, spaceAfter=6))

def safe(value):
    text = str(value).replace("—", "-").replace("·", "|")
    text = unicodedata.normalize("NFKD", text).encode("ascii", "replace").decode("ascii")
    return escape(text)

def body(label, value):
    return Paragraph("<b>" + safe(label) + "</b> " + safe(value), styles["EvidenceBody"])

story = [
    Paragraph("Job Match Lab", styles["Title"]),
    Paragraph("Codex Evidence Pack - private draft", styles["Heading2"]),
    body("Generated", manifest.get("generatedAt", "Unavailable")),
    body("Scope", "Reviewed milestone summaries. Missing telemetry is marked unavailable."),
]
lifecycle = ["Understand", "Plan", "Build", "Test", "Review", "Document", "Ship", "Automate"]
story.append(Paragraph("Lifecycle coverage", styles["EvidenceHeading"]))
for stage in lifecycle:
    ids = [s["id"] for s in sessions if stage in s["stage"].split(" / ")]
    story.append(body(stage, ", ".join(ids) or "No record"))

for record in sessions:
    heading = Paragraph(safe(record["id"] + " | " + record["stage"]), styles["EvidenceHeading"])
    story.append(KeepTogether([heading, body("Task", record["task"])]))
    for label, key in [("Start", "startedAt"), ("End", "endedAt"), ("Model", "model"),
                       ("Reasoning effort", "reasoningEffort"), ("Token usage", "tokens")]:
        value = record.get(key)
        if isinstance(value, (dict, list)):
            value = json.dumps(value, ensure_ascii=True)
        story.append(body(label, value if value is not None else "Unavailable"))
    story.append(body("Telemetry source", record.get("telemetrySource") or "Unavailable"))
    story.append(body("Telemetry scope", record.get("telemetryScope") or "Unspecified"))
    story.append(body("Effort decision", record.get("effortDecision") or "Not recorded"))
    story.append(body("Capability fit", record.get("capabilityFit") or "Not recorded"))
    story.append(body("Capabilities", ", ".join(record.get("capabilities", []))))
    story.append(body("Outcome", record.get("responseSummary") or "Unavailable"))
    story.append(body("Artifacts", ", ".join(record.get("artifacts", []))))
    story.append(body("Evidence type", record.get("evidenceType") or "Unspecified"))

if "--include-private-transcript" in sys.argv:
    transcript = json.loads((root / ".evidence-private/project-transcript.json").read_text(encoding="utf-8"))
    story.append(Paragraph("Private transcript appendix", styles["Title"]))
    story.append(body("Review required", transcript["warning"]))
    for turn in transcript["turns"]:
        story.append(Paragraph(safe(", ".join(turn["milestones"])), styles["EvidenceHeading"]))
        story.append(body("Started", turn["startedAt"]))
        for message in turn["messages"]:
            story.append(body(message["role"], message.get("timestamp") or "Unavailable"))
            text = message["text"]
            for offset in range(0, len(text), 1200):
                story.append(Paragraph(safe(text[offset:offset + 1200]).replace("\n", "<br/>"), styles["EvidenceBody"]))

def footer(canvas, doc):
    canvas.setFont("Helvetica", 9)
    canvas.setFillColor(colors.HexColor("#526079"))
    canvas.drawString(42, 25, "Job Match Lab | Codex Evidence Pack")
    canvas.drawRightString(A4[0] - 42, 25, str(doc.page))

doc = SimpleDocTemplate(str(output), pagesize=A4, leftMargin=42, rightMargin=42, topMargin=40, bottomMargin=45)
doc.build(story, onFirstPage=footer, onLaterPages=footer)
print(output)
