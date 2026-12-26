# Custom domain: fantasyhammer.com

Netlify site: `auctionsapp.netlify.app`  
Registrar / DNS: GoDaddy (`ns09.domaincontrol.com`, `ns10.domaincontrol.com`)

Netlify production domains:

- Primary: `www.fantasyhammer.com`
- Alias: `fantasyhammer.com` (redirects to primary)
- Netlify subdomain: `auctionsapp.netlify.app`

`thefantasyhammer.com` is not the registered domain. The GoDaddy domain is `fantasyhammer.com`.

## Live status (2026-12-26 19:01 IST)

| Check | Result |
|------|--------|
| `@` A | `75.2.60.5` |
| `www` CNAME | `auctionsapp.netlify.app` |
| Certificate | Let’s Encrypt, SAN `fantasyhammer.com`, `www.fantasyhammer.com` |
| Cert expiry | 2027-03-26 |
| `https://www.fantasyhammer.com` | HTTP/2 200, `server: Netlify`, title `The Fantasy Hammer` |
| `https://fantasyhammer.com` | 301 → `https://www.fantasyhammer.com/` |
| HTTP | 301 → HTTPS |

Leave MX (`smtp.secureserver.net`, `mailstore1.secureserver.net`) and SPF TXT unchanged. Do not buy a GoDaddy SSL certificate. Do not enable GoDaddy forwarding.

## Required GoDaddy records

GoDaddy does not support ALIAS/ANAME. Apex uses Netlify’s A-record fallback.

| Type | Name | Value | TTL |
|------|------|--------|-----|
| A | `@` | `75.2.60.5` | 600 or default |
| CNAME | `www` | `auctionsapp.netlify.app` | 600 or default |

## HTTPS

Netlify Let’s Encrypt is enabled. Auto-renews before 2027-03-26. Use **Renew certificate** only if the panel domains drift from DNS. Leave **Set custom certificate** unused.

## After cutover

- Backend CORS already allows any origin (`origin: true`).
- Cloudinary widgets list `https://auctionsapp.netlify.app` in `sources`. Confirm uploads still work on the custom domain.
- Playwright `AUDIT_BASE_URL` can switch to `https://www.fantasyhammer.com`.
