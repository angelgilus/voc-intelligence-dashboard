# VOC Intelligence Dashboard

An AI-powered **Voice-of-Customer (VOC)** system that turns raw customer-support
conversations into operational intelligence — across multiple markets, in real time.

This repository contains a **fully anonymized demo** of a production system I designed
and shipped. All data, brand names, and identifiers here are **synthetic** (a fictional
airline, "SkyReach Airlines"); the real deployment ran on live support data for a
different company and is not included for confidentiality reasons. The architecture,
data model, and dashboard logic are the real thing.

**[▶ View the live dashboard](https://angelgilus.github.io/voc-intelligence-dashboard/)**

## Demo

https://github.com/angelgilus/voc-intelligence-dashboard/assets/demo.mp4

<!-- If the video above doesn't render, GitHub needs it uploaded through the web editor.
     See "Adding the demo video" at the bottom of this README. The static preview below
     always works. -->

![Dashboard overview](docs/overview.png)

---

## The problem it solves

Support teams usually see only a sliver of what customers actually experience:

- Only ~10% of interactions get a voluntary CSAT rating, so the other 90% is invisible.
- Historical tickets are often mis-tagged (in the real deployment, ~50% were
  misclassified), so teams end up prioritizing the wrong frictions.
- Each business line and country has different problems, and they change every week.

The result is a team working on "half the truth." This system was built to fix that:
analyze **100% of conversations**, classify them consistently, and route each pain
point to the team that owns it.

---

## What it does

- **Reads every conversation, not a sample.** An LLM pipeline parses each support
  chat and extracts structured fields: intent, sentiment/tone, a short summary, and a
  cascading contact-reason taxonomy (L1 -> L2 -> L3).
- **Synthetic CSAT.** A model scores every conversation as satisfied / not satisfied,
  taking interaction coverage from ~10% to 100% so satisfaction can be measured on the
  full population instead of a biased sample.
- **Ownership routing.** Each issue is mapped to a business vertical and an owner team
  (Flight Ops, Airport, Payments, Loyalty, Product/Tech), so problems land with whoever
  can actually fix them.
- **Proportional friction rate.** Contacts are normalized per 1,000 bookings so
  high-volume countries aren't unfairly flagged.
- **Ask-the-data panel.** A built-in AI panel answers free-text questions about the
  currently filtered slice ("summarize the negative flight-delay conversations this
  week"), turning the dashboard into something non-analysts can interrogate directly.
- **Multi-market by design.** Country, city, tier, vertical, and week are all
  first-class filters, so the same system serves several markets at once.

---

## Architecture

```
 Support conversations
          |
          v
 +----------------------+    LLM classification pipeline
 |  Ingestion + parse   |    - intent / tone / sentiment
 |  (per conversation)  |    - L1->L2->L3 contact-reason taxonomy
 +----------+-----------+    - synthetic CSAT scoring
            |
            v
 +----------------------+
 |  Warehouse table     |    normalized VOC records
 |  (one row / ticket)  |
 +----------+-----------+
            |
            v
 +----------------------+
 |  Data layer (data.js)|    dimensions, taxonomy, friction rate
 +----------+-----------+
            |
            v
 +----------------------+
 |  Dashboard (React)   |    KPIs - trends - sentiment - top frictions
 |  + AI "ask" panel    |    - conversation drill-down
 +----------------------+
```

In the real deployment the ingestion/classification layer ran on a scheduled
pipeline writing to a cloud data warehouse; the dashboard read from that table.
In this demo, the warehouse table is replaced by a local synthetic dataset
(`voc_real_data.js`) so the UI runs with no backend.

---

## Tech

- **Frontend:** React (single-file, no build step), custom design-token CSS.
- **AI layer:** LLM-based classification, sentiment/intent extraction, synthetic CSAT.
- **Data modeling:** cascading taxonomy, per-market normalization, ownership mapping.
- **In the production version:** SQL + Python pipeline, cloud data warehouse,
  orchestration, and Slack alerting on anomaly spikes.

---

## Running the demo locally

The app loads React and Babel from a CDN and reads the `.jsx` files over HTTP,
so it needs to be served (opening `index.html` directly won't work because of
browser CORS rules on local files).

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

> A hosted version is also available via GitHub Pages — see the live-demo link at the top.

The AI "ask" panel calls a `window.claude.complete` helper that exists inside the
original host environment. Running standalone, that panel stays inert (or you can
stub it) - everything else works from the bundled synthetic data.

---

## Repository layout

```
.
├── index.html          # entry point, loads React + the app
├── styles.css          # design tokens + component styles
├── data.js             # dimensions, taxonomy, normalization logic
├── voc_real_data.js    # synthetic demo dataset (93 records)
├── voc_real.json       # seed conversations (18)
├── components.jsx      # shared UI atoms
├── views.jsx           # dashboard views + friction insights
├── ai_panel.jsx        # AI "ask the data" panel
├── app.jsx             # app shell, filters, layout
└── docs/               # screenshots
```

---

## A note on the data

Everything in this repo is synthetic and safe to share publicly. The conversations
were written to mirror the *shape* of real support traffic (delays, refunds, charge
disputes, baggage, account issues, membership) without reproducing any real customer,
agent, company, or internal system. It exists to demonstrate the system design - not
to expose anyone's data.

---

## Adding the demo video (one-time step)

GitHub only auto-plays videos that were uploaded through its web interface, which
rewrites them to an internal `user-attachments` URL. A raw `.mp4` committed to the
repo (like `docs/demo.mp4`) will **download** rather than play inline.

To make the demo play inline in this README:

1. Open this README on GitHub and click the **pencil (Edit)** icon.
2. Drag `docs/demo.mp4` into the editor where the `## Demo` section is.
3. GitHub uploads it and inserts a `https://github.com/.../assets/...` link — replace
   the placeholder link under `## Demo` with that one.
4. Commit the change.

The file also stays in `docs/demo.mp4` as a downloadable backup.
