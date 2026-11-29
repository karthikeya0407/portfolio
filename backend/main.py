"""Portfolio backend (FastAPI + SQLite).

Run:  cd backend && pip install -r requirements.txt && uvicorn main:app --reload
Open: http://localhost:8000   (serves the website AND the API)
"""
import json
import os
import smtplib
import sqlite3
import time
import urllib.request
from collections import defaultdict, deque
from contextlib import closing
from email.message import EmailMessage
from pathlib import Path

from fastapi import BackgroundTasks, Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, EmailStr, Field

BASE = Path(__file__).resolve().parent
SITE = BASE.parent                      # the website folder (index.html, ...)
DB_PATH = os.getenv("DB_PATH", str(BASE / "portfolio.db"))


def load_env_file():
    f = BASE / ".env"
    if f.exists():
        for line in f.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())


load_env_file()
ADMIN_TOKEN = os.getenv("ADMIN_TOKEN", "")
CORS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:8000").split(",") if o.strip()]

app = FastAPI(title="Karthikeya Portfolio API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=CORS, allow_methods=["GET", "POST"], allow_headers=["*"])


# ---------------- database ----------------
def db():
    con = sqlite3.connect(DB_PATH)
    con.row_factory = sqlite3.Row
    return con


def init_db():
    with closing(db()) as con:
        con.executescript("""
        CREATE TABLE IF NOT EXISTS messages(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            first_name TEXT NOT NULL, last_name TEXT DEFAULT '',
            email TEXT NOT NULL, message TEXT NOT NULL,
            ip TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP, read INTEGER DEFAULT 0);
        CREATE TABLE IF NOT EXISTS stats(key TEXT PRIMARY KEY, value INTEGER NOT NULL);
        INSERT OR IGNORE INTO stats(key, value) VALUES('visits', 0);
        """)
        con.commit()


init_db()


# ---------------- portfolio data (single source of truth) ----------------
PROFILE = {
    "name": "K. Karthikeya Sharma",
    "title": "AI Application Engineer",
    "location": "Hyderabad, India",
    "email": "karthikeya04.11.05@gmail.com",
    "phone": "+91 8977937330",
    "linkedin": "https://linkedin.com/in/kousika-karthikeya/",
    "github": "https://github.com/karthikeya0407",
}
SKILLS = {
    "Languages": ["Python", "SQL", "JavaScript", "TypeScript", "HTML", "CSS", "Bash"],
    "ML & LLMs": ["LLMs", "Prompt Engineering", "RAG", "Agentic AI", "AI Agents", "Hugging Face", "OpenAI API"],
    "Systems & APIs": ["FastAPI", "Docker", "REST APIs", "Linux", "Git/GitHub", "CI/CD"],
    "Data & Cloud": ["Pandas", "NumPy", "PostgreSQL", "SQLite", "Embeddings", "Semantic Search", "Hybrid Search"],
    "Infrastructure & Deployment": ["Docker", "Git/GitHub", "Linux", "CI/CD", "AWS/GCP", "Redis", "Kubernetes", "Cloud Deployment"],
    "AI Application Development": ["FastAPI", "Flask", "REST APIs", "Streamlit", "Gradio", "React.js", "Next.js", "Pydantic", "WebSockets"],
}


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/profile")
def profile():
    return PROFILE


@app.get("/api/skills")
def skills():
    return SKILLS


# ---------------- contact form ----------------
class ContactIn(BaseModel):
    first_name: str = Field(min_length=1, max_length=60)
    last_name: str = Field(default="", max_length=60)
    email: EmailStr
    message: str = Field(min_length=2, max_length=4000)
    website: str = ""          # honeypot: real users leave this empty


_hits: dict[str, deque] = defaultdict(deque)


def rate_limit(request: Request, limit=5, window=600):
    ip = request.client.host if request.client else "unknown"
    q, now = _hits[ip], time.time()
    while q and now - q[0] > window:
        q.popleft()
    if len(q) >= limit:
        raise HTTPException(429, "Too many messages. Please try again later.")
    q.append(now)
    return ip


def send_via_resend(m: ContactIn, to: str) -> bool:
    """Send the alert over HTTPS (works on hosts that block SMTP ports, e.g. Render free)."""
    key = os.getenv("RESEND_API_KEY")
    if not key:
        return False
    payload = {
        "from": os.getenv("RESEND_FROM", "Portfolio <onboarding@resend.dev>"),
        "to": [to],
        "reply_to": m.email,
        "subject": f"Portfolio message from {m.first_name} {m.last_name}".strip(),
        "text": f"From: {m.first_name} {m.last_name} <{m.email}>\n\n{m.message}",
    }
    req = urllib.request.Request(
        "https://api.resend.com/emails", data=json.dumps(payload).encode(),
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json",
                 "Accept": "application/json", "User-Agent": "portfolio-backend/1.0"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            print("resend email sent:", r.status)
    except Exception as e:
        print("email notification failed (resend):", getattr(e, "read", lambda: b"")() or e)
    return True


def send_mail(m: ContactIn):
    to = os.getenv("NOTIFY_TO") or os.getenv("SMTP_USER")
    if to and send_via_resend(m, to):
        return
    host, user, pw = os.getenv("SMTP_HOST"), os.getenv("SMTP_USER"), os.getenv("SMTP_PASS")
    if not (host and user and pw and to):
        print("email alerts are not configured (set RESEND_API_KEY or the SMTP_* settings)")
        return  # email is optional; message is already saved in the database
    msg = EmailMessage()
    msg["Subject"] = f"Portfolio message from {m.first_name} {m.last_name}".strip()
    msg["From"], msg["To"], msg["Reply-To"] = user, to, m.email
    msg.set_content(f"From: {m.first_name} {m.last_name} <{m.email}>\n\n{m.message}")
    try:
        with smtplib.SMTP(host, int(os.getenv("SMTP_PORT", 587)), timeout=15) as s:
            s.starttls()
            s.login(user, pw)
            s.send_message(msg)
    except Exception as e:  # never fail the request because email failed
        print("email notification failed (smtp):", e)


@app.post("/api/contact", status_code=201)
def contact(body: ContactIn, bg: BackgroundTasks, ip: str = Depends(rate_limit)):
    if body.website:                       # bot caught by honeypot: pretend success
        return {"ok": True}
    with closing(db()) as con:
        con.execute("INSERT INTO messages(first_name,last_name,email,message,ip) VALUES(?,?,?,?,?)",
                    (body.first_name.strip(), body.last_name.strip(), body.email, body.message.strip(), ip))
        con.commit()
    bg.add_task(send_mail, body)
    return {"ok": True, "detail": "Thank you! Your message has been received."}


def require_admin(x_admin_token: str = Header(default="")):
    if not ADMIN_TOKEN or x_admin_token != ADMIN_TOKEN:
        raise HTTPException(401, "Unauthorized")


@app.get("/api/messages", dependencies=[Depends(require_admin)])
def messages(limit: int = 100):
    with closing(db()) as con:
        rows = con.execute("SELECT * FROM messages ORDER BY id DESC LIMIT ?", (min(limit, 500),)).fetchall()
    return [dict(r) for r in rows]


@app.delete("/api/messages/{mid}", dependencies=[Depends(require_admin)])
def delete_message(mid: int):
    with closing(db()) as con:
        con.execute("DELETE FROM messages WHERE id=?", (mid,))
        con.commit()
    return {"ok": True}


# ---------------- visits + resume ----------------
@app.post("/api/visit")
def visit():
    with closing(db()) as con:
        con.execute("UPDATE stats SET value = value + 1 WHERE key='visits'")
        con.commit()
        v = con.execute("SELECT value FROM stats WHERE key='visits'").fetchone()["value"]
    return {"visits": v}


@app.get("/api/resume")
def resume():
    f = BASE / "assets" / "resume.docx"
    if not f.exists():
        raise HTTPException(404, "Resume not found")
    return FileResponse(f, filename="Karthikeya_Sharma_Resume.docx")


@app.get("/admin", include_in_schema=False)
def admin_page():
    return FileResponse(SITE / "admin.html")


# ---------------- serve the website (must be last) ----------------
app.mount("/", StaticFiles(directory=SITE, html=True), name="site")
