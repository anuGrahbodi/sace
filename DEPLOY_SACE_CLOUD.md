# Deploy Sacé to `https://sace.cloud` (100% Free on Cloudflare Workers)

Deploy **Sacé — Safe Café Camera** to **`https://sace.cloud`** at **$0/month** (no credit card required), with automatic HTTPS SSL, 0ms cold starts, global Edge CDN, and SQLite Durable Objects WebSocket Hibernation (100,000 requests/day free — easily supporting 100 to ~3,000 daily users).

---

## Step 1 — Connect `sace.cloud` to Cloudflare (Free)
1. Create a free account at https://dash.cloudflare.com (no credit card required).
2. Click **Add a domain** → enter `sace.cloud` → choose the **Free ($0)** plan.
3. Copy the 2 Cloudflare **Nameservers** assigned to your domain (`*.ns.cloudflare.com`).
4. Update the custom nameservers for `sace.cloud` in your domain registrar dashboard and wait for the status in Cloudflare to become **Active**.

---

## Step 2 — Deploy via GitHub Auto-Deploy (Recommended) or CLI

### Option A — GitHub Auto-Deploy (Cloudflare Dashboard)
1. Go to **Cloudflare Dashboard → Compute → Workers & Pages → Create**.
2. Choose **Import a repository (GitHub)** and select `anuGrahbodi/sace`.
3. Configure:
   - **Project name:** `sace`
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
4. Click **Save and Deploy**. Every future push to `main` deploys automatically.

### Option B — Deploy via Wrangler CLI
```powershell
npx wrangler login
npm run cf:deploy
```

---

## Step 3 — Bind Custom Domain `https://sace.cloud`
1. Open **Cloudflare Dashboard → Compute → Workers & Pages → `sace`**.
2. Go to **Settings → Domains & Routes → + Add → Custom domain**.
3. Enter **`sace.cloud`** (and optionally **`www.sace.cloud`**) → click **Add domain**.
4. Cloudflare automatically creates the DNS records and issues a free HTTPS SSL certificate within 1–2 minutes.

---

## Step 4 — Submit Sitemap to Google Search Console
1. Open https://search.google.com/search-console and add property **`sace.cloud`**.
2. Verify domain ownership via Cloudflare DNS.
3. Under **Sitemaps**, submit `https://sace.cloud/sitemap.xml`.
