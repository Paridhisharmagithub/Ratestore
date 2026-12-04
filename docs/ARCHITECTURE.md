# RateStore architecture notes

## Runtime components

```text
Browser
  React + TypeScript + React Router
  Axios (with credentials)
       |
       | HTTP / JSON + HTTP-only session cookie
       v
Express API (Node.js + TypeScript)
  Routes -> authentication -> role authorization -> Zod validation
       |
       v
  Controllers -> Prisma ORM -> PostgreSQL
```

The React app and API run as two local development servers. The frontend is served by Vite on port `5173`; Express listens on port `5000`. PostgreSQL listens on port `5432` by default.

## Role and permission model

| Capability | ADMIN | USER | STORE_OWNER |
|---|---:|---:|---:|
| Shared login | Yes | Yes | Yes |
| Public self-signup | No | Yes | No |
| Create users and assign roles | Yes | No | No |
| Create stores / assign an owner | Yes | No | No |
| View dashboard statistics | Yes | No | Own store only |
| Browse stores | Admin store listing | Yes | No |
| Submit/update a rating | No | Yes | No |
| View all users | Yes | No | No |
| View customer ratings | No | Own submitted ratings | Own store only |
| Change own password | Yes | Yes | Yes |

The browser redirects users based on their role, but all protected Express routes independently enforce the role. A frontend route guard is not treated as a security boundary.

## Data model

```text
User (1) -------- (0..1) Store
  |                  |
  |                  |
  +---- (many) Rating (many) ----+
```

- A `User` has one role: `ADMIN`, `USER` or `STORE_OWNER`.
- A store may have one assigned store owner. `Store.ownerId` is nullable and unique.
- A user may submit many ratings; each rating belongs to exactly one user and one store.
- `UNIQUE(userId, storeId)` prevents duplicate ratings for the same user/store pair.
- A PostgreSQL `CHECK` constraint prevents ratings outside 1–5.
- Store averages and counts are computed from the `Rating` records, so a rating update is automatically reflected in the average.

## Login and request lifecycle

1. The browser sends email/password to `POST /auth/login`.
2. Express looks up the normalized email and verifies the bcrypt password hash.
3. Express signs a short-lived JWT whose subject is the user's UUID and sets it as an HTTP-only `ratestore_token` cookie.
4. On protected requests, `authenticate` verifies the JWT and reloads the current user from PostgreSQL. The role is therefore not trusted from browser-supplied data.
5. `authorize(...)` checks the database-backed role before the controller runs.
6. Controllers validate the relevant resource ownership and execute business logic via Prisma.

## Rating lifecycle

### First submission

1. A normal user selects a store and a value from 1 to 5.
2. `POST /ratings` checks that the store exists.
3. The API checks for an existing rating by the same user for the same store.
4. The database composite unique constraint is the final guard against concurrent duplicate requests.
5. The API creates the rating. Store averages are calculated from the ratings table when stores are listed or the owner dashboard is loaded.

### Update

1. The user selects a new value for a store they have already rated.
2. The frontend sends `PATCH /ratings/:id`.
3. The backend updates only where both the rating ID and authenticated user ID match.
4. The aggregate average changes automatically because it is calculated from current rating rows.

## Owner data isolation

The owner endpoints derive the store from `req.user.id` using `Store.ownerId`. There is no `storeId` argument on those endpoints. This prevents an owner from selecting another store's ID to read another store's customer data.

## Validation responsibilities

- Client-side HTML constraints improve usability.
- Zod schemas on Express validate every submitted payload; clients can bypass browser validation, so backend validation is authoritative.
- PostgreSQL enforces email uniqueness, foreign keys, one-owner/one-store, one-rating-per-user/store, and the rating range.

## Deliberately omitted

The challenge does not require geocoding, store maps, images, email delivery, payments, analytics vendors, or a third-party rating provider. These are intentionally not integrated. This keeps the solution local, reproducible and independent of paid external API keys.
