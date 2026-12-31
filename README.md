# Hesaflow

**Send a document as a PDF or a photo, get checked, structured data for your business tools.**

You choose the fields to read, so Hesaflow is not tied to one kind of document: invoices, receipts, purchase orders. It reads each document with a vision model, shows where every value was found, and flags what a person should look at. Results go out through an API and signed webhooks.

The examples below use invoices.

[![CI](https://github.com/miguelngansop/hesaflow/actions/workflows/ci.yml/badge.svg)](https://github.com/miguelngansop/hesaflow/actions/workflows/ci.yml)

![Walkthrough: an invoice is sent, read, then checked next to the document](docs/images/walkthrough.gif)

| Check a value on the page | Try a template on a sample |
| --- | --- |
| ![A selected value is outlined on the invoice](docs/images/validation.png) | ![Template editor with the result of a trial](docs/images/template.png) |
| **Follow what came in** | **Connect another system** |
| ![Documents of an instance with their status](docs/images/documents.png) | ![API examples, keys and webhook settings](docs/images/integration.png) |
| **Dark theme** | **Public site** |
| ![Same list in the dark theme](docs/images/dark.png) | ![Landing page](docs/images/landing.jpg) |

*Screenshots of the demo. Companies, people and amounts are invented, and the demo's readings are prepared in advance. The app is in French; the public pages exist in French and English.*

## Try it without any key

Requires Node 20.19 or later and Python 3.12.

```bash
git clone https://github.com/miguelngansop/hesaflow.git
cd hesaflow

# API, on http://localhost:8000
cd backend
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export DEBUG=true DEMO_MODE=true
python -m app.demo.seed
uvicorn app.main:app

# Web app, in another terminal, on http://localhost:5173
npm install
VITE_DEMO_MODE=true npm run dev
```

The demo needs no account, no database server and no key. It reads the five documents of [`backend/app/demo/samples`](backend/app/demo/samples). Set `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` before starting the API to read your own.

## What it does

- **Templates**: choose the fields and table columns to read, or let the model suggest them from a sample document.
- **Any layout**: French or English, PDF or phone photo, tables over several pages.
- **Side-by-side checking**: click a value to see it on the page, correct it, approve it.
- **Honest confidence**: scores come from the model. When it gives none, none is shown.
- **API and webhooks**: one key per instance, with scopes and an hourly limit. Webhooks are signed and retried.
- **Workspaces** isolated from each other, with Stripe subscriptions.

## How it works

```mermaid
flowchart LR
  W[Web app<br/>React] --> A[API<br/>FastAPI]
  X[ERP, script] -->|API key| A
  A --> P[(Postgres)]
  A --> F[(Private files)]
  A --> R[(Redis)] --> K[Worker<br/>Celery]
  K -->|page images| M[Vision model<br/>Claude or GPT]
  K --> P
  K -->|signed webhook| X
```

1. The API checks the file, stores it, and answers at once.
2. A worker turns the pages into images sized for the model, and asks for the fields in a fixed JSON shape.
3. The answer is checked: unknown fields and impossible positions are dropped, a missing required field sends the document to review.

[**docs/architecture.md**](docs/architecture.md) explains the rest: access rules, failure handling, data model, decisions and known limits.

## Tests

```bash
cd backend && pip install -r requirements-dev.txt && ruff check . && pytest
npm run lint && npm run build && npm test
```

The API has 183 tests, run on SQLite and on Postgres in CI. They use the real application and a migrated database. Only the outside world is replaced: model, Stripe, email, webhook receivers. One test calls every route anonymously, another makes a tenant try every route with the ids of another.

## Run it for real

1. Create a [Supabase](https://supabase.com) project for sign-in, with a private bucket named `documents`.
2. Copy `backend/.env.example` to `backend/.env` and `.env.example` to `.env`, then fill them in.
3. Start the back end with `docker compose up --build` and the web app with `npm run dev`.

Without a worker, `RUN_TASKS_INLINE=true` reads documents inside the API process.

## About this repository

This is a cleaned version of the code behind [hesaflow.softlydesign.com](https://hesaflow.softlydesign.com), published without its history. The back end was reorganized and partly rewritten for this release, so it differs from the deployed version.

[Source available, all rights reserved](LICENSE). © 2026 Regis Armel Ngansop
