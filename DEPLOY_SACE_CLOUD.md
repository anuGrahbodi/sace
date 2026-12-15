# Deploy Sacé to `https://sace.site` (100% Free on Cloudflare Workers)

Deploy **Sacé — Safe Café Camera** to **`https://sace.site`** at **$0/month** (no credit card required), with automatic HTTPS SSL, 0ms cold starts, global Edge CDN, and SQLite Durable Objects WebSocket Hibernation (100,000 requests/day free — easily supporting 100 to ~3,000 daily users).

---

## Step 1 — Connect `sace.site` to Cloudflare (Free)
1. Create a free account at https://dash.cloudflare.com (no credit card required).
2. Click **Add a domain** → enter `sace.site` → choose the **Free ($0)** plan.
3. Copy the 2 Cloudflare **Nameservers** assigned to your domain (`*.ns.cloudflare.com`).
4. Update the custom nameservers for `sace.site` in your domain registrar dashboard and wait for the status in Cloudflare to become **Active**.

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

## Step 3 — Automatic Custom Domain (`https://sace.site`)
`wrangler.jsonc` already includes `"custom_domain": true` for **`sace.site`** and **`www.sace.site`**, so Cloudflare automatically creates DNS records and issues a free HTTPS SSL certificate during deployment.

---

## Step 4 — Submit Sitemap to Google Search Console
1. Open https://search.google.com/search-console and add property **`sace.site`**.
2. Verify domain ownership via Cloudflare DNS.
3. Under **Sitemaps**, submit `https://sace.site/sitemap.xml`.
