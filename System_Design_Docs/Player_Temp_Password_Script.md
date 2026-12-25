# Player temporary password (ops script)

Import-time temp passwords appear only in the **Connections Master import summary** (`createdUsersWithTempPasswords` in the upload API response). Mongo stores **bcrypt** hashes; the original plaintext cannot be recovered.

## Reset / issue a new temp password

From `auction_backend`:

```bash
npm run player:temp-password -- --email dhanaraj@gmail.com --reset
```

Or by `userId`:

```bash
npm run player:temp-password -- --userId <uuid> --reset
```

Output includes `temporaryPassword` once. Sets `mustChangePassword: true` (same as new imports).

Lookup only (no password change):

```bash
npm run player:temp-password -- --email dhanaraj@gmail.com
```

Uses `MONGODB_URI` or `.env` `MONGO_*` (default DB `auction_app`), same as purge script.

## Related

- [`Provisioned_User_First_Login.md`](./Provisioned_User_First_Login.md)
- `auction_backend/scripts/player-temp-password.ts`