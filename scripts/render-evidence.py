from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, white
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.lib.pagesizes import A4
from xml.sax.saxutils import escape

root = Path(__file__).resolve().parents[1]
out = root / ".evidence-private" / "Codex-Evidence-Pack-draft.pdf"
out.parent.mkdir(exist_ok=True)
c = canvas.Canvas(str(out), pagesize=A4)
c.setTitle("Job Match Lab | Codex Evidence Pack")
W,H = A4
ink = HexColor("#16233d")
muted = HexColor("#52617a")
accent = HexColor("#5844c7")
style = ParagraphStyle("body", fontName="Helvetica", fontSize=10, leading=15, textColor=ink)
def page(n, title, subtitle):
    c.setFillColor(ink); c.rect(0,H-115,W,115,fill=1,stroke=0)
    c.setFillColor(HexColor("#bfb6ff")); c.setFont("Helvetica-Bold",10)
    c.drawString(42,H-30,"BUILD WITH CODEX  /  EVIDENCE PACK")
    c.setFillColor(white); c.setFont("Helvetica-Bold",23); c.drawString(42,H-63,title)
    c.setFont("Helvetica",10); c.drawString(42,H-85,subtitle)
    c.setStrokeColor(HexColor("#dedbea")); c.line(42,42,W-42,42)
    c.setFillColor(muted); c.setFont("Helvetica",9)
    c.drawString(42,27,"Job Match Lab  |  Solo project")
    c.drawRightString(W-42,27,str(n))
def block(y, title, body):
    c.setFillColor(accent); c.setFont("Helvetica-Bold",12); c.drawString(42,y,title)
    p=Paragraph(escape(body),style)
    _,h=p.wrap(W-84,700); p.drawOn(c,42,y-9-h)
    return y-9-h-20
page(1,"Job Match Lab","Project overview and lifecycle evidence")
y=H-145
y=block(y,"Problem and result","A local-first workspace for finding remote roles, reviewing skill overlap, tailoring resume versions and tracking applications. A learning-hour simulator compares hypothetical skill plans.")
y=block(y,"Understand / Plan","Defined the job seeker workflow and constraints, including free data access and private resume handling. Documented product scope in docs/PRODUCT.md and project guidance in AGENTS.md.")
y=block(y,"Build","Implemented the React workspace, public job feed adapters, local resume import and versioning, application tracker and skill simulator. Changes are recorded in Git commits.")
y=block(y,"Test / Refine","Ran 27 unit tests, 21 synthetic benchmark checks, a production build and browser smoke flows. Refined the learning-hour optimizer and resume review flow. Synthetic checks do not measure real-world accuracy.")
y=block(y,"Document / Ship / Automate","Documented setup, data source limitations and evidence collection. A runnable local build and CI / scheduled sync workflows are available. Public hosting and scheduled runs require repository configuration.")
c.showPage()
page(2,"Codex use and verification","Recorded capabilities, decisions and limits")
y=H-145
y=block(y,"Capability fit","Workspace inspection and file editing supported implementation. Shell commands ran tests and Git operations. Browser smoke testing verified search, resume import, saving versions, tracking and simulator flows. Documentation research informed source integration.")
y=block(y,"Model and effort discipline","The desktop session did not expose a reliable model name, reasoning effort or token count in the recorded summaries. These fields are unavailable. No values are estimated. The optional CLI capture workflow records available usage and requested settings for future runs.")
y=block(y,"Engineering checks","Run npm test, npm run build and npm run benchmark. The benchmark uses synthetic checks. Job feeds can change or fail; previous data is retained on source failure. Location and skill overlap are indicative, with uncertainty shown.")
y=block(y,"Evidence and privacy","This pack summarizes work from the same conversation. Raw chats, personal resumes and private logs are excluded. Reviewed records are in evidence/sessions/ and the generated index is evidence/EVIDENCE_PACK.md. Git history contains the implementation milestones.")
y=block(y,"Submission checks","Add the public GitHub repository and live URL or runnable release in the submission form. Verify source terms and the final release before submitting. Official stage naming and any additional telemetry requirements should be checked against workshop guidance.")
c.showPage(); c.save()
print(out)
