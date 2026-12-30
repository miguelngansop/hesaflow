# Architecture

How Hesaflow is put together, and why. Code references point to the file that holds the rule.

- [Overview](#overview)
- [Life of a document](#life-of-a-document)
- [Reading a document](#reading-a-document)
- [Who can see what](#who-can-see-what)
- [Connecting another system](#connecting-another-system)
- [Billing](#billing)
- [Data model](#data-model)
- [When something fails](#when-something-fails)
- [Decisions](#decisions)
- [Known limits](#known-limits)

## Overview

```mermaid
flowchart LR
  subgraph browser["Browser"]
    W[Web app<br/>React, TypeScript]
  end
  X[Other system<br/>ERP, script]

  subgraph server["Server"]
    A[API<br/>FastAPI]
    K[Worker<br/>Celery]
  end

  subgraph data["Data"]
    P[(Postgres)]
    R[(Redis<br/>queue, rate limits)]
    F[(Private files<br/>Supabase Storage)]
  end

  AU[Supabase Auth]
  M[Vision model<br/>Claude or GPT]
  S[Stripe]

  W -->|session token| A
  W -.->|sign-in| AU
  X -->|API key| A
  A --> P
  A --> R
  A --> F
  R --> K
  K --> P
  K --> F
  K -->|page images| M
  K -->|signed webhook| X
  A <-->|checkout, events| S
```

The browser talks to Supabase for sign-in only. Data and files always go through the API, so the access rules exist in one place.

| Folder | Role |
| --- | --- |
| `src/` | Web app. `components/` by screen, `services/` for API calls, `types/` for the shapes they return |
| `backend/app/api/` | Routes: read the request, call a service, shape the response |
| `backend/app/services/` | Business rules. Every function takes the tenant it works for |
| `backend/app/ai/` | Page images, prompts, providers, checks on the answer. Knows nothing about HTTP or the database |
| `backend/app/worker.py` | Background tasks and their retries |
| `backend/app/models/`, `backend/migrations/` | Tables, and how they got there |
| `backend/app/demo/` | Sample documents and seed script |

## Life of a document

```mermaid
sequenceDiagram
  actor U as User or other system
  participant A as API
  participant Q as Redis
  participant W as Worker
  participant M as Vision model
  U->>A: POST /api/instances/7/upload
  A->>A: check size, type and rights
  A->>A: store the file, create the extraction
  A->>Q: ids only
  A-->>U: 202, status "processing"
  Q->>W: ids
  W->>M: page images, fields to read
  M-->>W: values, scores, positions
  W->>W: check the answer, save it
  W-->>U: signed webhook
  U->>A: corrects or approves the values
```

A **template** lists the fields to read and the columns of the line-item table. An **instance** is a working copy of a template that receives documents, for example "Suppliers 2026". The fields are copied, so changing a template never breaks an instance in use.

| Status | Meaning |
| --- | --- |
| `processing` | Waiting for the worker, or being read |
| `completed` | Every required field was found |
| `invalid` | Read, but a required field is missing: someone must look at it |
| `error` | Could not be read. `extraction_metadata.error` says why |
| `cancelled` | Stopped by a person |

## Reading a document

`backend/app/ai/` works in three steps.

**1. Pages become images** (`pages.py`). The file type is detected from the first bytes, because names and headers can lie. PDF pages are drawn at up to 216 dpi, photos are turned upright. Each image is then sized to the largest format the model reads without shrinking it. This is what makes positions reliable: the model answers in pixels of the image it saw, and that image is the one we sent.

**2. The model answers in a fixed shape** (`schemas.py`, `providers.py`). Both providers are called with a JSON schema. Fields come back as a list of `{name, value, confidence, box}`, not as object keys, so the schema is the same for all templates. The prompt states that the document is data: a sentence printed on an invoice is never an instruction.

**3. The answer is checked** (`reader.py`). Fields that the template does not list are dropped. Boxes that fall outside the page are dropped too, and the value is kept. Positions are converted to thousandths of the page, so that the interface can draw them at any zoom.

A score or a position the model did not give stays empty. It is never replaced by a default, because people use it to decide what to check.

## Who can see what

Three kinds of callers exist (`backend/app/auth.py`):

| Caller | Proof | Reaches |
| --- | --- | --- |
| Member | Supabase session token: signature, expiry, audience | Everything in their workspace |
| API key | `X-API-Key`, stored as a SHA-256 hash | One instance, within its scopes |
| Stripe | Signature of the request body | The billing webhook |

- The workspace is looked up in the database from the user id. A tenant id found in a token or a request is ignored: `user_metadata` can be edited by the user.
- Every query of a service filters on the tenant. Another tenant's object answers 404, exactly like one that does not exist.
- System templates belong to a tenant nobody is a member of. Everyone can use them, nobody can change them.
- File paths are built from ids and start with the tenant. No part of them comes from the user.
- Row level security is on for all tables, without any policy. Supabase publishes the `public` schema through its own REST API, and this closes that door.

`tests/test_access.py` lists the routes from the OpenAPI schema and calls each one anonymously, so a new unprotected route fails the build. The same file makes one tenant try every route with the ids of another.

## Connecting another system

Send a document and read the result with a key created in the "Integration" tab:

```bash
curl -H "X-API-Key: $KEY" -F file=@invoice.pdf https://…/api/instances/7/upload
curl -H "X-API-Key: $KEY" https://…/api/instances/7/extractions/42/status
```

| Scope | Allows |
| --- | --- |
| `read` | See the instance and its extractions |
| `write` | Send documents |
| `delete` | Delete extractions |

A webhook saves polling. Hesaflow posts `extraction.completed`, `extraction.invalid` or `extraction.failed`:

```json
{
  "event": "extraction.completed",
  "sent_at": "2026-12-02T14:03:21+00:00",
  "instance_id": 7,
  "extraction": {
    "id": 42,
    "file_id": "5c1f…",
    "filename": "invoice.pdf",
    "status": "completed",
    "extracted_data": { "Total": "1144.76", "table_data": [] },
    "confidence_scores": { "Total": 0.99 },
    "error": null
  }
}
```

The signature covers the raw body. Check it before parsing:

```python
expected = "sha256=" + hmac.new(secret.encode(), raw_body, hashlib.sha256).hexdigest()
if not hmac.compare_digest(expected, request.headers["X-Hesaflow-Signature"]):
    abort(401)
```

The receiver's address is chosen by a customer, so `services/webhooks.py` only calls public addresses, does not follow redirects, and connects to the exact IP it checked. A second DNS lookup could give another answer.

## Billing

The server knows the prices; the browser only sends the name of a plan. Stripe can deliver an event twice, or an old one after a new one. A subscription event therefore only means "look again": the current state is read from Stripe, then saved. Invoices are recorded once, by their Stripe id.

## Data model

```mermaid
erDiagram
  tenants ||--o{ tenant_memberships : has
  tenants ||--o{ subscriptions : has
  tenants ||--o{ billing_history : has
  template_categories ||--o{ document_templates : groups
  document_templates ||--o{ template_fields : lists
  document_templates ||--o{ template_table_fields : lists
  document_templates |o..o{ extraction_instances : "copied into"
  extraction_instances ||--o{ instance_fields : lists
  extraction_instances ||--o{ instance_table_fields : lists
  extraction_instances ||--o{ instance_extractions : receives
  extraction_instances ||--o{ instance_activities : logs
  extraction_instances ||--o{ instance_api_keys : "opened by"
  extraction_instances ||--o| webhook_configs : notifies
```

Every table except `tenants` carries a `tenant_id`. Extracted values are stored as JSON, since each template has its own fields.

## When something fails

| Failure | What happens |
| --- | --- |
| Model busy or unreachable | Up to 3 new tries, 30 s, 1 min and 2 min apart |
| Answer cut off or malformed | Reported as an error, never saved as an empty result |
| Damaged or protected file | Status `error`, with a sentence that says so |
| Worker killed | The task is acknowledged only when done, so Redis hands it out again after an hour |
| Task delivered twice | The second one sees that the document is no longer `processing`, and stops |
| Document deleted or cancelled while being read | The result is dropped |
| Queue down during an upload | The extraction is marked `error` at once, instead of waiting forever |
| Webhook receiver down | Up to 5 new tries over half an hour. A refusal (4xx) is final |
| Redis down | Rate limits let requests through |

## Decisions

**A vision model instead of OCR and rules.** One call reads any layout, in French or in English, tables included. The price is a few seconds per document and a cost per page. Positions and scores come from the same call, which is why a person can check a document quickly.

**A worker instead of long requests.** Reading takes from seconds to minutes. The API answers at once, and a restart does not lose documents.

**No database connection held while the model works.** The transaction is closed before the call and a new one saves the result. A few slow documents cannot exhaust the pool.

**API keys are hashed with SHA-256, not bcrypt.** A key is 256 random bits: there is nothing to guess, and a plain hash can be looked up through an index.

**The demo runs the real code.** Only the model is replaced, and only for the sample documents. Any other document is refused instead of being answered with invented data.

## Known limits

- Documents are read up to 10 pages. The interface shows when pages were left out.
- The quotas shown on the pricing page are not enforced by the API.
- The video on the landing page shows a comparison with purchase orders and a direct link to accounting software. This code does neither: data leaves by CSV export, API or webhook.
- One user belongs to one workspace. Invitations are not implemented.
- Files uploaded in the template editor are not cleaned up. Set a lifecycle rule on the `uploads` folder.
- Webhook secrets are stored in clear, because signing needs them. Database access must stay restricted.
