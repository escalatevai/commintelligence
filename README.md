# PRVAIL — Malaysian Communications Intelligence

A multi-tenant media and communications intelligence platform for Malaysian
agencies and in-house teams. Live at **https://prvail.khaliffhaned.workers.dev**; contact
hello@prvail.my. Built on Cloudflare (Pages, Workers AI, D1, Vectorize, R2).

## What it does today

- **Coverage** — Malaysian news in English, Bahasa Melayu, 中文 and தமிழ், pulled
every five minutes from configurable RSS sources and Google News Malaysia. Every
mention is clipped with a link to the original article. Semantic search through
Vectorize; coverage and sentiment link to source stories
(volume, sentiment shares, net sentiment, share of voice).
- **Channels** — beyond the news: public Bluesky posts, a client's own WhatsApp Business number, the
Facebook Page or Threads profile the organisation owns, and Telegram public
channels or groups with the bot. Text, link and time only: no names, no phone
  numbers. Bluesky keeps its own source label. LinkedIn matches count as company
  coverage only when the post is about the company; link-only and platform-use
  posts stay out of its coverage totals. Social buzz counts on demand are labelled as social buzz.
- **3R Watch** — headlines on race, religion and royalty are flagged, with the
clients they name. It is a keyword reading, not a finding: review the story
before acting. A holding-statement draft is one click away, and on a live alert
owners can have a WhatsApp message sent to the people named.
- **Verify** — check a claim against the coverage behind it. Results are leads,
not verdicts, and each one links to its source.
- **Report** — a daily AI summary, plus weekly and monthly reports with a written
  summary and PDF export. Approved reports can be shared with a client through a
  private link that can be revoked.
- **Respond** — draft statements and pitches, identify journalists from their
bylines, track follow-ups and route drafts through approvals. In the Newsroom,
pick a client, give the AI a brief and get a press release draft to edit,
approve and publish. Ask V.Ai about your own coverage: answers come from your
data, with each story cited.
- **Client WhatsApp (the differentiator)** — a client pairs their own WhatsApp
Business number; Meta delivers messages to `POST /webhooks/whatsapp`. Text is
minimised (phones and emails blanked), stored for 14 days under the
organisation/client, and AI-tagged the same way as news. Receive-only: no
access token is stored. This is the practical way to see dark-social signals
that public tools cannot.
- **Bayesian signal fusion** — public news, client WhatsApp and social evidence
are combined by a Beta-Binomial model into a posterior net sentiment with a
credible interval and a per-channel breakdown. Channel weights reflect source
reliability. Exposed as `fused` on client coverage and via the
`fused_sentiment` metric.
- **Compliance posture** — PDPA 2010 data minimisation, audit log, owner-only
export and organisation deletion, advisory-only risk flags, and 14-day retention
for social, WhatsApp, Facebook, Threads and Telegram text. The platform does not
scrape private groups and does not store phone numbers or WhatsApp IDs.

## What is monitored, and what is next

Monitored today: Malaysian news outlets, Google News Malaysia, public Bluesky posts, Telegram public
channels and bot groups, client-paired WhatsApp Business, and broadcast, podcast
or video clips you upload for transcription.

Coming soon: Facebook Page mentions, Threads mentions, YouTube comments, Reddit
posts, Instagram, X/TikTok social buzz and live broadcast capture. Anything listed
as coming soon is not monitored today; the site says so plainly.

## Public site and the app

The public landing page is the React app in `landing/`; it is built and copied to
`dist/` by `npm run build`. The full commintelligence app is served at
`/workspace/`. The new desk design is built from `desk-app/` and served at
`/workspace/desk/`. The desk has eight screens: Clients, Coverage, Clippings,
Drafts, Campaigns, Approvals, Feeds and Reports, all reading the same Pages
Functions. Clippings can be added, campaigns opened and approval steps decided
from the desk. Adding or removing a news feed stays in the full app, because the
feed list is shared by every organisation. Campaign tasks and notes stay in the
full app too. The Pages Functions stay at the domain
root (`/api/*`, `/webhooks/*`, `/n/*`, `/r/*`), so every screen calls the same
backend. The landing's Sign in link opens `/workspace/?signin=1`.

## Run locally (full stack, Cloudflare)

This runs the built site plus the `functions/` API with local D1, KV, R2, queue and
Durable Object bindings. Vectorize and Workers AI reach the real account service
in local dev, so those calls can cost money.

```bash
npm install
npm run build
# copy .dev.vars.example names into .dev.vars, then set local values
npx wrangler d1 migrations apply DB --local
npx wrangler pages dev dist --port 8789 --ip 127.0.0.1
```

- `.dev.vars` is ignored by Git. `PASSWORD_PEPPER` and `MFA_ENCRYPTION_KEY` only
  need local placeholder values.
- Do not use port 8788 if the Vite preview harness is using it; 8789 was free in
  the verified run.
- Check `http://127.0.0.1:8789/` for the site and `/api/health` for bindings.
  `degraded` with `search: fail` is expected locally, because Vectorize has no
  local simulation.
- AI calls are remote even in local dev. Keep deep health checks off locally
  unless you want a real model call.

## Feed management (no code deploy required)

Sources live in the `feeds` table (migration `0022_feeds.sql`). Owners can list,
add, disable and remove sources through `/api/feeds`; the path form
`/api/feeds/<id>` does not work on this platform, pass `?id=` instead. The puller
polls `active = 1` feeds only and writes health (`last_ok`, `last_items`,
`last_error`, `last_ts`) back on every run.

## Setup

1. Cloudflare Pages project, with D1, Vectorize and Workers AI bound.
2. Apply migrations before deploying the code that reads new columns
   (`npx wrangler d1 migrations apply <db> --remote`).
3. Optional secrets: `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`,
   `YOUTUBE_API_KEY`, `REDDIT_CLIENT_ID` / `SECRET`, `GNEWS_API_KEY`,
   `TURNSTILE_KEY` / `TURNSTILE_SECRET`, `LUNARCRUSH_API_KEY`.
4. Build command `npm run build`, output `dist`.

## Client WhatsApp, risk flags and home state

Operator setup, once: create the Meta app with the WhatsApp product, set
`WHATSAPP_VERIFY_TOKEN` and `WHATSAPP_APP_SECRET`, register the callback
`https://<domain>/webhooks/whatsapp` and subscribe to `messages`, then have an
owner paste the Phone number ID and complete pairing with the displayed code.

What is stored: minimised message text, time and direction. No phone numbers or
WhatsApp IDs, no access token. 14-day retention.

Risk flags: every newly tagged item (news, social, WhatsApp) gets an advisory
`risk` flag (`none`, `scam`, `impersonation`, `hate_racial`, `other_harmful`) and a
confidence. The classifier is conservative and judges only the text; flags below
the organisation threshold are hidden. `GET /api/risk` supports CSV export for
client reports.

Home state: clients can be pinned to a state or federal territory; Monitor and
the map open on it. Migrations `0015_whatsapp_risk.sql` and
`0016_client_home_state.sql` must be applied before the code that reads those
columns is deployed.

## Sign-up bot check (Turnstile)

Off until both are set. Create a Turnstile widget, then set
`TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET`.

## Drafting from coverage, holding statements and external approval

`POST /api/draft` accepts optional fields: `coverage` (`{ clientId, days? }` or
`{ itemIds }`) to build a factual brief from matching mentions; `holding: true` or
`format: "holding"` for a calm, non-committal holding statement with a lower
temperature and a prompt that forbids liability admissions and speculation; and
`external: true` with `approverIds` to create an approval request before the
draft is treated as final. All existing limits, brand-voice rules and audit
logging still apply, and a pure `{ "brief": "..." }` request works as before.

## Status and contact

PRVAIL is in early access for a limited group of Malaysian communications and PR
professionals. The product, plans and responsible-AI notice live at
https://prvail.khaliffhaned.workers.dev. Questions: hello@prvail.my or +60 17-236 2137.
