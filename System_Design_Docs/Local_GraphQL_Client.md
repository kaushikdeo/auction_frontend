# Local GraphQL Client

## Symptom
Login and other Apollo operations fail with `Failed to fetch` / `ApolloError` while the frontend is served from `http://localhost:3000`.

## Cause
`src/graphql/client/index.js` pointed HTTP and WebSocket traffic at `https://auctions-backend.onrender.com/graphql`. That Render service currently returns HTTP 503 with `x-render-routing: suspend` and body `This service has been suspended.` The browser surfaces the failed request as `TypeError: Failed to fetch`.

The local backend at `http://localhost:4000/graphql` is healthy.

## Local configuration
Apollo URLs come from `src/utils/apiConfig.js` and `.env`:

```bash
REACT_APP_GRAPHQL_HTTP_URL=http://localhost:4000/graphql
REACT_APP_GRAPHQL_WS_URL=ws://localhost:4000/graphql
```

Production values live in `.env.production`. See [Environment_Config.md](./Environment_Config.md).

## Verification
1. `GET http://localhost:4000/health` returns `{"health":"OK"}`.
2. Browser `POST http://localhost:4000/graphql` with `{ __typename }` succeeds.
3. Login against the local backend no longer produces `Failed to fetch`.
