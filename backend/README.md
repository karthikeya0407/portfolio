# Portfolio backend

FastAPI + SQLite. It serves the website and these endpoints:

| Method | Path | What it does |
|---|---|---|
| POST | /api/contact | Saves a contact-form message (validation, spam trap, rate limit, optional email alert) |
| GET | /api/messages | List messages (needs `X-Admin-Token` header) |
| DELETE | /api/messages/{id} | Delete a message (admin) |
| POST | /api/visit | Increments and returns the visit counter |
| GET | /api/resume | Downloads the resume |
| GET | /api/profile, /api/skills | Profile and skills as JSON |
| GET | /api/health | Health check |

## Run
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env     # set ADMIN_TOKEN (and SMTP_PASS for email alerts)
uvicorn main:app --reload
```
Open http://localhost:8000 and the contact form, resume button and visit counter all use this API.

Read your messages:
```bash
curl -H "X-Admin-Token: YOUR_TOKEN" http://localhost:8000/api/messages
```
