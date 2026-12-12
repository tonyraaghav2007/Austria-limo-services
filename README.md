# Austria Limo Service

Luxury chauffeur, airport transfer, and private tour booking website with an integrated Node.js backend and dispatch console.

## Local Run

```bash
npm start
```

Open `http://localhost:8080/`.

## Deploying on Render

This repository includes `package.json` and `render.yaml` configured for a Render **Web Service** (Node runtime):

- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Health Check Path**: `/healthz`

### Keeping Tour Requests Across Free-Tier Spin-Downs / Redeploys

Render's default local filesystem resets whenever a free-tier service spins down or redeploys. To persist incoming tour requests permanently:

1. **Free Cloud Storage (Upstash Redis REST — works on Render Free Tier)**:
   - Create a free Redis database at Upstash and set these Render environment variables:
     - `UPSTASH_REDIS_REST_URL`
     - `UPSTASH_REDIS_REST_TOKEN`
2. **Or Render Persistent Disk (Paid Web Service)**:
   - Mount a disk (e.g., `/var/data`) and set `DATA_DIR=/var/data`.
3. **Optional Instant Alerts**:
   - Set `WEBHOOK_URL` (Discord, Slack, Make, or Google Apps Script webhook) to receive instant notifications whenever a guest submits a tour request.
4. **Optional Custom Credentials & Session Secret**:
   - Set `SESSION_SECRET` to a random string.
   - Optionally override `ADMIN_ID` and `ADMIN_PASSWORD` (defaults to `admin` / `ALS2026`).
