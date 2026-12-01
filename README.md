# Lead Workflow Dashboard

A full-stack Flask + SQLite demo app for managing leads through a workflow pipeline. Includes CRUD, stage transitions, activity log, notes, duplicate-email prevention, search/filter, dashboard stats, and CSV export.

![Lead Workflow Dashboard](screenshots/dashboard.png)

## Features
- **Lead intake:** create leads with name, email, source, service, notes
- **Workflow stages:** New → Contacted → Qualified → Proposal → Won / Lost
- **Activity log:** stage changes and notes recorded per lead
- **Duplicate guard:** prevents duplicate lead email entries
- **Search & filter:** by text and stage
- **CSV export:** download leads as CSV
- **Local persistence:** SQLite auto-created at `instance/app.db`

## Local run
```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python app.py
```
Open `http://127.0.0.1:5003`.

## Notes
- Demo/portfolio project. No real client data, no external services.
