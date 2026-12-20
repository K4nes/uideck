# UIDeck Self-Hosted Screenshot Service

Minimal Playwright HTTP server for UIDeck's web app captures (`Add URL` live preview, manual save, and `Refresh snapshot`). Plugs directly into `SCREENSHOT_API_URL` and `SCREENSHOT_API_KEY` with zero changes to `apps/web`.

- **Viewport:** `1440×900` (`deviceScaleFactor: 1`)
- **Format:** `image/jpeg` (quality `88`) by default to keep Vercel preview payloads fast and well under the 4.5 MB limit (`&format=png` optional)
- **Security:** Bearer token auth (`timingSafeEqual`), SSRF DNS checks blocking localhost/private/metadata IPs, capped concurrency (`MAX_CONCURRENCY=2`), and `init: true` + `shm_size: 1gb`

## 1. Deploy on your VPS

Copy `services/screenshot/` to your VPS (or clone the repo), then:

```bash
cd services/screenshot
cp .env.example .env
# Generate a secret and put it into .env as SCREENSHOT_API_KEY
openssl rand -hex 32

docker compose up -d --build
```

Verify locally on the VPS:

```bash
curl http://127.0.0.1:3100/health
curl -H "Authorization: Bearer <YOUR_SECRET>" \
  "http://127.0.0.1:3100/screenshot?url=https://reactbits.dev" \
  -o test.jpg
```

## 2. Expose over HTTPS (Caddy example)

Point a subdomain (e.g. `snap.yourdomain.com`) at your VPS, then add to your `Caddyfile`:

```caddyfile
snap.yourdomain.com {
  reverse_proxy 127.0.0.1:3100
}
```

Reload Caddy (`sudo systemctl reload caddy`).

## 3. Connect Vercel (`apps/web`)

Set these two environment variables in **Vercel → Project Settings → Environment Variables**, then redeploy:

```env
SCREENSHOT_API_URL=https://snap.yourdomain.com/screenshot?url={url}
SCREENSHOT_API_KEY=<YOUR_SECRET>
```

Leave `SCREENSHOT_API_URL` unset if you ever want to fall back to Microlink.
