# Stillnote

Stillnote is a personal digital notebook for organizing learning notes. Create notebooks for subjects or projects, add dated pages, and write with a rich-text editor. The app runs locally and stores its data in SQLite.

## Features

- **Notebook library:** create, rename, describe, color, open, and delete notebooks. Each card shows its page count.
- **Notebook search:** use Workspace → Search or press **Ctrl+K** to find a notebook by name.
- **Page search:** inside a notebook, search page titles and saved page content.
- **Dated pages:** add multiple pages on the same date, edit page dates, move between pages, and delete pages.
- **Rich-text writing:** headings, bold, italic, underline, bullet and numbered lists, checklists, quotes, code blocks, tables, links, undo, and redo.
- **Automatic saving:** title, date, and body changes save after a short pause. The editor shows the save state.
- **Persistent storage:** notebook and page data are saved in `data/stillnote.db`.
- **Appearance:** responsive layout, warm paper-style editor, and a light/dark theme toggle.

## Requirements

- Windows PowerShell
- Python 3.10 or newer
- Node.js 18 or newer (includes npm)
- Internet access for the first dependency installation

## Quick start

1. Open PowerShell in the `digital-notebook` folder.
2. Run the startup script:

   ```powershell
   .\start.ps1
   ```

3. Open the app at [http://localhost:5173](http://localhost:5173).

The first run creates a Python virtual environment, installs the backend and frontend packages, initializes the SQLite database, and starts both services in background PowerShell processes. Later runs reuse the installed dependencies.

The FastAPI interactive documentation is available at [http://localhost:8000/docs](http://localhost:8000/docs).

To stop the services, close the two server PowerShell windows or stop the processes listening on ports `5173` and `8000`.

## Manual setup

### Backend

In PowerShell:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

### Frontend

In a second PowerShell window:

```powershell
cd frontend
npm install
npm run dev
```

Vite serves the frontend on port `5173`. The frontend calls the API at `http://localhost:8000/api` by default. To use a different API base URL, set `VITE_API_URL` before starting Vite, for example:

```powershell
$env:VITE_API_URL = 'http://localhost:8000/api'
npm run dev
```

## Data and backups

The backend creates `data/stillnote.db` automatically on startup. Back up this file to preserve your notebooks. The database and dependency folders are excluded from Git by `.gitignore`.

This version is a local, single-user application. It does not include accounts, cloud sync, or a PostgreSQL deployment configuration. The database uses SQLAlchemy and can be adapted to PostgreSQL by changing the connection URL and installing a PostgreSQL driver.

## API overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/notebooks` | List notebooks and their page counts |
| `POST` | `/api/notebooks` | Create a notebook |
| `GET` | `/api/notebooks/{id}` | Read one notebook |
| `PUT` | `/api/notebooks/{id}` | Update a notebook |
| `DELETE` | `/api/notebooks/{id}` | Delete a notebook and its pages |
| `GET` | `/api/notebooks/{id}/pages` | List the pages in a notebook |
| `POST` | `/api/notebooks/{id}/pages` | Create a page in a notebook |
| `GET` | `/api/pages/{id}` | Read a page |
| `PUT` | `/api/pages/{id}` | Update page title, content, date, or position |
| `DELETE` | `/api/pages/{id}` | Delete a page |

## Project layout

```text
digital-notebook/
├── backend/
│   ├── app/main.py          # FastAPI app, SQLAlchemy models, schemas, and routes
│   └── requirements.txt
├── data/                    # SQLite database created at runtime
├── frontend/
│   ├── src/
│   │   ├── components/      # Sidebar, notebook cards, and page editor
│   │   ├── api.ts           # Frontend API client
│   │   ├── App.tsx          # Dashboard, search, notebooks, and page screens
│   │   └── styles.css
│   ├── package.json
│   └── vite.config.ts
├── start.ps1
└── README.md
```

## Build the frontend

```powershell
cd frontend
npm run build
```

## Deploy on the free profile

The repository includes a Render Blueprint (`render.yaml`) and a multi-stage `Dockerfile`. The single web service builds the Vite frontend, serves it through FastAPI, and uses PostgreSQL for durable notebook storage.

1. Create a free PostgreSQL project with [Neon](https://neon.com/) and copy its connection URL. Use the pooled URL and keep its SSL parameters.
2. In Render, create a Blueprint from the `main` branch of this GitHub repository. Render reads `render.yaml` from the repository root.
3. When prompted, set `DATABASE_URL` to the Neon connection URL and choose a long, unique `NOTEBOOK_PASSWORD`. Render generates `SESSION_SECRET` for the signed, secure login cookie.
4. Deploy the Blueprint and use the `onrender.com` address Render provides. Stillnote will ask for the notebook password before opening the library.

The free Render web service can sleep after inactivity, so the first request after a quiet period can take longer. Neon’s free plan has usage limits; check its current [plan details](https://neon.com/pricing). Do not remove the production checks for `DATABASE_URL` and `NOTEBOOK_PASSWORD`: they prevent deployment with an ephemeral SQLite database or an open notebook.

The hosted Neon database is separate from the local SQLite database and starts empty. Local notebook data is not transferred by the deployment setup.

## Deployment environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection URL for hosted deployments. SQLite is used locally when this is unset. |
| `NOTEBOOK_PASSWORD` | Enables the private single-user login in production. |
| `SESSION_SECRET` | Signs the secure login session cookie. Generate a unique secret; Render Blueprint generates one automatically. |
| `ENVIRONMENT` | Set to `production` to require PostgreSQL and a notebook password, and mark session cookies secure. |
| `CORS_ORIGINS` | Optional comma-separated allowed origins when hosting the frontend separately. |
