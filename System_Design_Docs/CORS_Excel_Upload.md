# CORS for `/excel_upload`

Connections Master import uses `POST {REACT_APP_API_BASE_URL}/excel_upload` from the React app (port 3000). GraphQL had CORS only on `/graphql`; the REST upload route did not, which caused browser **CORS error** / **Failed to fetch**.

**Fix:** Global `cors({ origin: true, credentials: true })` on the Express app in `auction_backend/src/server.ts` (before routes).

**Render 500 HTML:** `uploads/` is gitignored. Backend now creates that directory before multer writes the file. See `auction_backend/System_Design_Docs/Excel_Upload.md`.

**Dev:** `nodemon.json` watches `src/**/*.ts` so server changes reload. Use Node 20 (`nvm use 20`); Node 26 can crash on `buffer-equal-constant-time` at boot.

```bash
cd auction_backend && npm run start:dev
```

Frontend does not need a restart for CORS; reload the page after backend is up.