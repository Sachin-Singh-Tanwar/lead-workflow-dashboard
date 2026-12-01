# Lead Workflow Dashboard (Demo)

A local, browser-based demo dashboard for lead intake and pipeline tracking. Built with plain HTML/CSS/JS and `localStorage` — no backend or external API required.

![Lead Workflow Dashboard](screenshots/dashboard.png)

## What it demonstrates
- Clean dashboard UI and responsive layout
- Lead intake form and pipeline/status management
- Search/filter and client-side state persistence
- Simple workflow-oriented product thinking

## Local run
Option 1: open `index.html` directly in a browser.

Option 2 (recommended): serve locally
```bash
# Python
python -m http.server 8080
```
Then open `http://127.0.0.1:8080`.

## Notes
- Demo data is stored in browser `localStorage`.
- No real client data, credentials, or external services are used.
- Intended as a portfolio/demo project.
