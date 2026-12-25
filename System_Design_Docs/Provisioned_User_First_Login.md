# Provisioned users — temporary password and first login

## Goal

When an auctioneer **adds someone who does not yet have an account**, the system creates the user with a **temporary password**. On **first successful login**, the player must **set a new password** before using the app. Users who already completed that step (self-registration or prior password change) sign in normally.

## Who is “new”?

| Path | Creates user? | Today |
|------|----------------|--------|
| Master `excel_upload` | Yes, if email not in DB | Fixed pattern `{localPart}@123`; no forced change |
| `addConnections` | No — only links existing `userId`s | Search must find existing user |
| `registerUser` | Yes — self signup | User-chosen password; treat as **not** provisional |

**Rule:** Set provisional flag only when the **system** generates the initial password (Excel provision, future “create & connect” API). Never force change after self-`registerUser`.

## Data model (planned)

On `User` document:

| Field | Type | Meaning |
|-------|------|---------|
| `mustChangePassword` | `boolean` | `true` until user completes mandated password change |
| `passwordSetAt` | `Date` (optional) | When user last set password willingly |

**Migration:** all existing users → `mustChangePassword: false`.

**Temp password:** generate per user on create (e.g. `crypto.randomBytes` → readable string); store hashed like today via Mongoose pre-save. **Do not** log plaintext in production; return once in structured import/create API response for auctioneer handoff.

## API (planned)

| Mutation / field | Behavior |
|------------------|----------|
| `loginUser` | After valid password, return `requiresPasswordChange` on `AuthenticatedUser` from `mustChangePassword` |
| `changePassword(currentPassword, newPassword)` | Auth required; verify current; hash new; set `mustChangePassword: false`, `passwordSetAt` |
| `getMe` | Include `mustChangePassword` for logged-in user |
| `excel_upload` response | Extend with `createdUsers: [{ email, temporaryPassword }]` (or secure download) for rows that were **new** |

Fix: `loginUser` should `await bcrypt.compare` (today it does not).

## Frontend (planned)

1. **Login** — if `requiresPasswordChange`, store token but route to `/change-password` (or modal), not role picker / dashboard.
2. **Change password page** — new password + confirm; calls `changePassword`; then continue normal post-login flow (role selection, etc.).
3. **Private routes** — if `getMe.mustChangePassword`, only allow `/change-password` and logout until cleared.
4. **Connections import** — after Master upload, show summary: “N new accounts created” with one-time temp passwords (copy column); link to doc for sharing with players.

Existing users: `mustChangePassword === false` → unchanged login UX.

## Security notes

- Temp passwords are single-use in practice (changed on first login).
- Optional later: email temp password (`B4` invite flow in workflow plan); out of scope for v1.
- Auctioneers must not reuse predictable `{emailLocal}@123` in production after this change.

## Related

- [`Connections_Pool_and_Buckets.md`](./Connections_Pool_and_Buckets.md)
- [`Players_Excel_Upload.md`](./Players_Excel_Upload.md)