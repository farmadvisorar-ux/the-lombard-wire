# The Lombard Wire — Financial Broadsheet & Market Tone SaaS

An editorial financial wire and subscriber research publication powered by [APITube News API (`https://api.apitube.io/v1/news/everything`)](https://apitube.io).

## Editorial Design & Revenue Architecture

- **Broadsheet Print Aesthetic**: Warm cotton newsprint stock (`#F7F3EB`), carbon ink (`#141210`), claret editorial accents (`#8B1E2F`), `Newsreader` serif headlines, and `IBM Plex Mono` tabular market figures—free of dark-mode gradients, icon clutter, or AI buzzwords.
- **Reader (`per_page=5`) → Professional ($29/mo) & Trading Desk ($99/mo) Funnel**:
  - **Reader (Free)**: Shows the top 5 wire dispatches per desk/query and the lead story's Desk Note, holding subsequent wire dispatches behind a classic subscriber gate.
  - **Professional ($29/mo)**: Opens 25-story live APITube sweeps, Major Publications filtering (`OPR >= 8.0`), Desk Notes on every dispatch, unlimited tracked tickers, and CSV ledger downloads.
  - **Trading Desk ($99/mo)**: Opens 50-story sweeps, 5 team seats, and webhook forwarding.
- **3-Minute Server Cache**: `src/lib/apitube.ts` caches upstream queries server-side for 3 minutes to protect APITube credit margins.

## Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3088](http://localhost:3088).

## Connecting Your APITube API Key

Click **"Wire: Sample Edition (Connect API Key)"** in the masthead or set `APITUBE_API_KEY=your_real_key_here` in `.env.local`.
