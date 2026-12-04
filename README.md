# RateStore — Full-Stack Store Rating Platform

RateStore is a role-based store rating application built for the FullStack Intern Coding Challenge.

## Stack

- **Frontend:** React 18, TypeScript, Vite, React Router, Axios, Lucide icons, custom responsive CSS
- **Backend:** Node.js, Express 4, TypeScript, Zod
- **Database:** PostgreSQL with Prisma ORM and SQL migrations
- **Authentication:** JWT in an HTTP-only cookie, bcrypt password hashing, role-based access control

There are no paid or third-party business APIs. The frontend calls the Express REST API included in this repository. PostgreSQL runs locally or in Docker. A local JWT secret is configured in the backend environment file.

## Features included

### System administrator
- Dashboard statistics: total users, stores and ratings
- Create normal users, administrators and store owners
- Create stores and optionally assign an existing, unassigned store owner
- Browse/search/filter/paginate users and stores
- Sort user and store tables by supported fields
- View user detail and, for store owners, their store's average rating and rating count

### Normal user
- Self-registration and login
- Browse and search stores by name/address
- View overall rating and their own submitted rating
- Submit one rating per store and update it later
- View their rating history
- Change password

### Store owner
- Login using the shared login page
- View assigned store, average rating and total rating count
- View customer names, emails, ratings and submission dates for their own store only
- Change password

### Validation and security
- Name: 20–60 characters
- Address: required, maximum 400 characters
- Password: 8–16 characters, at least one uppercase letter and one special character
- Email: standard email validation and unique database constraint
- Rating: integer from 1 to 5, also enforced with a PostgreSQL CHECK constraint
- One rating per user/store pair using a composite unique constraint
- Passwords stored as bcrypt hashes
- JWT stored in an HTTP-only cookie; backend routes enforce roles
- Login rate limiting, Helmet headers, CORS allowlist and centralized error handling
- Pagination and whitelisted sorting/filtering on backend listing APIs

## Requirements

- Node.js 20.0+ (Node 20 LTS recommended)
- npm 10+
- PostgreSQL 14+ **or** Docker Desktop with Docker Compose

## 1. Start PostgreSQL

### Option A — local PostgreSQL

Create a database named `ratestore_db` in pgAdmin or `psql`:

```sql
CREATE DATABASE ratestore_db;
```

### Option B — Docker

From the project root:

```bash
docker compose up -d db
```

Docker exposes PostgreSQL on `localhost:5432` with:

- Database: `ratestore_db`
- User: `postgres`
- Password: `postgres`

Do not use these example credentials for a production deployment.

## 2. Configure the backend

```bash
cd backend
```

Copy `.env.example` to `.env` and update `DATABASE_URL` and `JWT_SECRET`.

PowerShell:

```powershell
Copy-Item .env.example .env
```

Example local connection string:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/ratestore_db?schema=public"
JWT_SECRET="replace-this-with-a-long-random-secret-at-least-32-characters"
```

Install dependencies and create the database schema:

```bash
npm install
npm run db:generate
npm run db:deploy
```

For first-time development, this also works:

```bash
npm run db:migrate -- --name init
```

The repository includes an initial SQL migration. `npm run db:deploy` applies it without creating a new migration.

## 3. Create the first administrator

Set the `SEED_ADMIN_*` values in `backend/.env`. The example values in `.env.example` create:

- Email: `admin@ratestore.local`
- Password: `ChangeMe!123`

These are local development credentials only. Change them before sharing or deploying the application.

Run:

```bash
npm run db:seed
```

The seed script hashes the password and creates/updates the administrator. It never stores the password as plain text.

## 4. Run the backend

From `backend/`:

```bash
npm run dev
```

Backend: `http://localhost:5000`

Health check: `http://localhost:5000/api/v1/health`

## 5. Run the frontend

Open a second terminal:

```bash
cd frontend
```

PowerShell:

```powershell
Copy-Item .env.example .env
```

Install and run:

```bash
npm install
npm run dev
```

Frontend: `http://localhost:5173`

The frontend's `.env` defaults to `http://localhost:5000/api/v1`. If your backend runs elsewhere, update `VITE_API_URL`.

## 6. First login and application walkthrough

1. Open `http://localhost:5173`.
2. Sign in using the seeded administrator credentials.
3. In **Add user**, create a store owner. Use a name of at least 20 characters and a password that meets the validation rule.
4. In **Add store**, assign that Store Owner to the new store.
5. Create a normal user from the public **Sign up** page (or create one from the Admin panel).
6. Sign in as the normal user, open **Discover stores**, select 1–5 stars, and submit a rating.
7. Change the rating to test the update flow.
8. Sign in as the store owner to see the average rating and customer rating list.
9. Sign in as admin to inspect dashboard statistics and listing filters/sorting.

The role is read from the authenticated account. Normal public sign-up always creates a `USER`; users cannot self-select administrator or store-owner privileges.

## API reference

Base URL: `http://localhost:5000/api/v1`

All authenticated endpoints use the HTTP-only `ratestore_token` cookie. The browser client is configured with `withCredentials: true`.

### Health and authentication

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/health` | Public | API health check |
| POST | `/auth/signup` | Public | Register a normal user |
| POST | `/auth/login` | Public | Shared login for all roles |
| POST | `/auth/logout` | Public/session | Clear session cookie |
| GET | `/auth/me` | Authenticated | Current user and role |
| PATCH | `/auth/change-password` | Authenticated | Change current password |

Signup body:

```json
{
  "name": "Alexandra Catherine Johnson",
  "email": "alexandra@example.com",
  "address": "12 Example Road, Example City",
  "password": "Password!23"
}
```

Login body:

```json
{ "email": "admin@ratestore.local", "password": "ChangeMe!123" }
```

Change password body:

```json
{ "currentPassword": "Password!23", "newPassword": "NewPass!456" }
```

### Administrator endpoints

All require `ADMIN` role.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/admin/dashboard/stats` | Total users, stores and ratings |
| GET | `/admin/users` | List users with search/filter/sort/pagination |
| POST | `/admin/users` | Create an account with a selected role |
| GET | `/admin/users/:id` | View user details and owner rating summary |
| GET | `/admin/stores` | List stores with search/sort/pagination |
| POST | `/admin/stores` | Create a store and optionally assign an owner |
| GET | `/admin/stores/:id` | View store details and rating summary |

List query parameters:

- `search`: searches name, email and address for users; name, email and address for admin stores
- `role`: `ADMIN`, `USER` or `STORE_OWNER` (users endpoint)
- `page`: 1-based page number
- `limit`: page size, maximum 100
- `sortBy`: users: `name`, `email`, `address`, `role`, `createdAt`; stores: `name`, `email`, `address`, `createdAt`
- `order`: `asc` or `desc`

Create user body:

```json
{
  "name": "Alexandra Catherine Johnson",
  "email": "alexandra@example.com",
  "address": "12 Example Road, Example City",
  "password": "Password!23",
  "role": "STORE_OWNER"
}
```

Create store body:

```json
{
  "name": "Central Market Store",
  "email": "hello@centralmarket.example",
  "address": "45 Market Street, Example City",
  "ownerId": "owner-user-uuid-or-null"
}
```

### Normal-user endpoints

All require `USER` role.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/stores` | Browse/search stores and current user's rating |
| GET | `/stores/:id` | Get one store and current user's rating |
| GET | `/ratings/my` | View own rating history |
| POST | `/ratings` | Submit a rating |
| PATCH | `/ratings/:id` | Update own rating |

Store list query: `search`, `page`, `limit`, `sortBy` (`name`, `email`, `address`, `createdAt`), `order`.

Submit rating body:

```json
{ "storeId": "store-uuid", "rating": 5 }
```

Update rating body:

```json
{ "rating": 4 }
```

A duplicate `POST` for the same user/store pair returns HTTP 409. Use `PATCH` to modify the existing rating. The `/ratings/my` listing supports pagination and sorting by `updatedAt`, `rating`, or store `name`.

### Store-owner endpoints

All require `STORE_OWNER` role. The server finds the store using the authenticated owner ID; clients cannot choose another store's ID.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/owner/dashboard` | Own store, average rating and count |
| GET | `/owner/ratings` | Customers and ratings for own store |

Owner ratings query: `page`, `limit`, `sortBy` (`createdAt`, `updatedAt`, `rating`, `name`, `email`), `order`.

### Response conventions

Success:

```json
{
  "success": true,
  "message": "Optional human-readable message",
  "data": {}
}
```

Errors:

```json
{ "success": false, "message": "A useful error message" }
```

Paginated list endpoints return `data` as an array plus a `pagination` object containing `page`, `limit`, `total`, and `totalPages`.

## Test the API with Postman

Import `docs/RateStore.postman_collection.json` and `docs/RateStore_Local.postman_environment.json` into Postman, then select the **RateStore Local** environment. The collection contains example requests for public auth, administrator, normal-user and store-owner endpoints. Postman should retain the `ratestore_token` cookie after login. Log out or switch accounts when testing a different role. Replace the `ownerId`, `storeId`, `ratingId` and `userId` variables with IDs returned by your own API responses.

## Project structure

```text
ratestore-project/
├── backend/
│   ├── prisma/                 # Schema, SQL migration and admin seed
│   └── src/
│       ├── config/             # Environment configuration
│       ├── lib/                # Prisma client
│       ├── middleware/         # Authentication, roles, validation, errors
│       ├── modules/            # Auth, admin, stores, ratings, owner
│       └── utils/              # Helpers and shared validation
├── frontend/
│   └── src/
│       ├── api/                # Axios client
│       ├── components/         # Reusable UI components
│       ├── context/            # Authentication context
│       ├── layouts/            # Shared dashboard layout
│       ├── pages/              # Auth and role dashboards
│       └── types/              # Shared frontend types
├── docs/                     # Postman collection and environment
├── docker-compose.yml
└── README.md
```

## Important implementation notes / next improvements

This is a local-development challenge implementation, not a production deployment as-is. Before production:

1. Use HTTPS and set secure cookie settings; configure a proper domain and CORS allowlist.
2. Add CSRF protection for cookie-authenticated state-changing requests.
3. Add automated backend tests (Jest/Vitest + Supertest) and frontend tests.
4. Add structured logging, monitoring, backups and deployment secrets management.
5. Consider refresh-session rotation, session revocation and account recovery.
6. Review retention/deletion requirements for customer data.

The assignment does not require store images, email notifications, payments, maps, or a third-party rating service, so those are intentionally not included.
