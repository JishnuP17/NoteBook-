# NoteBook — Stillnote

Stillnote is a personal digital notebook for keeping learning notes organized. Create a notebook for each subject or project, add dated pages, and write in a rich-text editor. It runs locally with a React frontend, FastAPI backend, and SQLite database.

The complete application lives in [`digital-notebook/`](digital-notebook/). See the [full setup and feature guide](digital-notebook/README.md) for manual installation, API details, data backups, and troubleshooting.

## Quick start on Windows

Requirements: Python 3.10 or newer, Node.js 18 or newer, and internet access for the initial dependency installation.

From PowerShell at the repository root:

```powershell
cd digital-notebook
.\start.ps1
```

Then open [http://localhost:5173](http://localhost:5173). The FastAPI documentation is available at [http://localhost:8000/docs](http://localhost:8000/docs).

The first run creates a backend virtual environment, installs the Python and JavaScript dependencies, creates the SQLite database, and starts both services. The launcher can be run again to restart the app.

## Free online deployment

The project includes a Render Blueprint and Dockerfile for a private hosted deployment. It serves the built frontend and API from one service and uses Neon PostgreSQL for durable data. See the [deployment instructions](digital-notebook/README.md#deploy-on-the-free-profile). Hosted setup requires a Neon database URL and a private notebook password in Render’s environment settings. Existing local SQLite notes are not copied automatically.

## What’s included

- Notebook creation, editing, cover colors, page counts, and deletion.
- Workspace search by notebook name and page search by title or content.
- Multiple dated pages per notebook, with page navigation and automatic saving.
- Rich-text formatting: headings, bold, italic, underline, bulleted and numbered lists, checklists, quotes, code blocks, and tables.
- Responsive library and paper-style writing view, with a light/dark theme toggle.
- Local SQLite persistence in `digital-notebook/data/stillnote.db`.

## Project structure

```text
digital-notebook/
├── backend/       FastAPI API and SQLAlchemy models
├── data/          SQLite database created at runtime
├── frontend/      React, TypeScript, Vite, and TipTap editor
├── start.ps1      Windows setup and startup script
└── README.md      Detailed project documentation
```

This is a local, single-user app. It currently has no accounts or cloud sync. Back up the SQLite database file to preserve your notes.
