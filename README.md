# RateStore — Store Rating Platform

A full-stack, role-based web application for discovering stores and submitting ratings. The platform provides separate functionality for System Administrators, Normal Users, and Store Owners through one shared authentication system.

Built for the **FullStack Intern Coding Challenge**.

## Contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Database design](#database-design)
- [Requirements](#requirements)
- [Run locally](#run-locally)
- [Default administrator account](#default-administrator-account)
- [API reference](#api-reference)
- [Validation and business rules](#validation-and-business-rules)
- [Postman collection](#postman-collection)
- [Project structure](#project-structure)
- [Implementation notes](#implementation-notes)

## Features

### System Administrator

- View dashboard statistics: total users, stores, and submitted ratings.
- Create Normal User, Administrator, and Store Owner accounts.
- Create stores and optionally assign an existing Store Owner.
- View and search users and stores.
- Filter users by role.
- Sort and paginate user and store listings.
- View user details, including the assigned store's rating summary for Store Owners.

### Normal User

- Register through the public signup page and log in through the shared login page.
- Browse and search stores by name or address.
- View each store's overall rating and their own submitted rating.
- Submit one rating per store and update that rating later.
- View their rating history.
- Change their password.

### Store Owner

- Log in through the shared login page.
- View their assigned store's average rating and total rating count.
- View the customers who rated their store, including customer name, email, rating, and submission date.
- Sort and paginate the customer rating list.
- Change their password.

### Shared functionality

- Role-based dashboards and backend authorization.
- Form validation on the frontend and backend.
- Responsive dashboard layout.
- Search, filtering, sorting, and pagination for supported listings.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, React Router, Axios, Lucide React |
| Styling | Responsive custom CSS |
| Backend | Node.js, Express 4, TypeScript |
| Validation | Zod |
| Database | PostgreSQL |
| ORM and migrations | Prisma |
| Authentication | JWT in an HTTP-only cookie |
| Password hashing | bcryptjs |
| API testing | Postman collection included |

The application uses its own Express REST API. **No paid service, third-party business API, or external API key is required.** PostgreSQL can run locally or in Docker.

## Architecture

The frontend communicates with the Express backend over REST. The backend validates requests, authenticates the current user, checks role permissions, applies business rules, and accesses PostgreSQL through Prisma.

```text
React + TypeScript frontend
          |
          | HTTP requests (HTTP-only session cookie)
          v
Express + TypeScript REST API
          |
          +-- Authentication and role middleware
          +-- Request validation (Zod)
          +-- Controllers and business logic
          |
          v
       Prisma ORM
          |
          v
      PostgreSQL
```

### Authentication and authorization

- All roles use the same login endpoint.
- Login sets a JWT in an HTTP-only cookie named `ratestore_token`.
- The browser sends the cookie with API requests; the frontend Axios client is configured with `withCredentials: true`.
- Backend middleware verifies the session and checks the user's role before protected operations.
- Public signup always creates a `USER` account. A user cannot select or grant themselves an administrator or store-owner role.

## Database design

The database has three main models:

| Model | Purpose | Important fields and relationships |
|---|---|---|
| `User` | Stores all platform accounts | `id`, `name`, `email`, `password`, `address`, `role` |
| `Store` | Stores registered stores | `id`, `name`, `email`, `address`, optional `ownerId` referencing `User` |
| `Rating` | Stores user ratings | `id`, `userId`, `storeId`, `rating`, timestamps |

Key database rules:

- User email addresses are unique.
- A rating must be an integer from 1 to 5. This is validated by the API and a PostgreSQL `CHECK` constraint.
- A user can have only one rating per store. A composite unique constraint enforces this rule.
- Foreign keys maintain the relationships between users, stores, and ratings.
- A store can have at most one assigned owner, and an owner can be assigned to at most one store in this implementation.
- Overall store ratings are calculated from submitted ratings; an average is not maintained as a separate manually updated value.

The Prisma schema is in `backend/prisma/schema.prisma`. The initial SQL migration is in `backend/prisma/migrations/`.

## Requirements

- Node.js 20 or newer (Node.js 20 LTS or a current LTS release recommended).
- npm 10 or newer.
- One of:
  - PostgreSQL 14 or newer, or
  - Docker Desktop with Docker Compose.

You do not need to configure Windows system environment variables. The backend reads its local settings from `backend/.env`, a text file created from the included example.

## Run locally

### 1. Get the project

Clone the repository or download the project ZIP, then open the project folder in a terminal.

### 2. Start PostgreSQL

Choose **one** option.

#### Option A — Docker (quickest setup)

From the project root, run:

```bash
docker compose up -d db
```

The included Docker Compose file starts PostgreSQL with these local-development settings:

| Setting | Value |
|---|---|
| Host | `localhost` |
| Port | `5432` |
| Database | `ratestore_db` |
| Username | `postgres` |
| Password | `postgres` |

These example credentials are only for local development. Do not use them for a public deployment.

#### Option B — Existing local PostgreSQL installation

Create a database named `ratestore_db` using pgAdmin or `psql`:

```sql
CREATE DATABASE ratestore_db;
```

Use your local PostgreSQL username and password in the connection string in the next step.

### 3. Configure and start the backend

Open a terminal in the project root and run:

```powershell
cd backend
Copy-Item .env.example .env
```

Open `backend/.env` in a text editor. Set `DATABASE_URL` for the PostgreSQL option you selected and set a private `JWT_SECRET` with at least 32 characters.

For the Docker setup above, use:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ratestore_db?schema=public"
JWT_SECRET="replace-this-with-a-private-random-secret-at-least-32-characters"
```

For an existing local PostgreSQL installation, replace the username and password in `DATABASE_URL` with your own database credentials.

You can generate a random secret with Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the generated value into `JWT_SECRET` in `backend/.env`.

Install the backend dependencies, generate the Prisma client, apply the checked-in migration, and create the initial administrator:

```bash
npm install
npm run db:generate
npm run db:deploy
npm run db:seed
```

Start the backend:

```bash
npm run dev
```

The backend runs at `http://localhost:5000`.

API health check: `http://localhost:5000/api/v1/health`

> **Note:** `npm run db:deploy` applies the migration already included in this repository. You do not need to create a new migration for the initial setup.

### 4. Start the frontend

Open a second terminal in the project root:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

The frontend already defaults to `http://localhost:5000/api/v1`, so you do not need a frontend `.env` file for the default local setup. If the backend runs at a different URL, create `frontend/.env` from `frontend/.env.example` and update `VITE_API_URL`.

### 5. Verify the application

1. Log in with the seeded administrator account shown below.
2. In the Admin dashboard, create a Store Owner account.
3. Create a store and assign that Store Owner to it.
4. Register a Normal User through the public signup page, or create one from the Admin dashboard.
5. Log in as the Normal User, browse stores, submit a rating, and update it.
6. Log in as the Store Owner and verify the store's average rating and customer rating list.
7. Log in as Admin and verify dashboard statistics, user/store listings, filters, sorting, and pagination.

## Default administrator account

The backend `.env.example` includes local seed defaults:

| Field | Development value |
|---|---|
| Email | `admin@ratestore.local` |
| Password | `ChangeMe!123` |

The seed script reads `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, and `SEED_ADMIN_ADDRESS` from `backend/.env`. It hashes the password before storing it.

Change the seed password in `backend/.env` before sharing the application or deploying it. Running the seed script again updates the seeded administrator to the values currently configured in that file.

## API reference

Base URL: `http://localhost:5000/api/v1`

Authenticated endpoints use the `ratestore_token` HTTP-only cookie set by the login endpoint. The browser client sends credentials automatically.

### Health and authentication

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/health` | Public | API health check |
| `POST` | `/auth/signup` | Public | Register a Normal User |
| `POST` | `/auth/login` | Public | Shared login for all roles |
| `POST` | `/auth/logout` | Public; clears cookie | Log out in the current browser |
| `GET` | `/auth/me` | Authenticated | Get the current account and role |
| `PATCH` | `/auth/change-password` | Authenticated | Change the current user's password |

Signup request body:

```json
{
  "name": "Alexandra Catherine Johnson",
  "email": "alexandra@example.com",
  "address": "12 Example Road, Example City",
  "password": "Password!23"
}
```

Login request body:

```json
{
  "email": "admin@ratestore.local",
  "password": "ChangeMe!123"
}
```

Change-password request body:

```json
{
  "currentPassword": "Password!23",
  "newPassword": "NewPass!456"
}
```

### Administrator endpoints

All administrator endpoints require the `ADMIN` role.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/admin/dashboard/stats` | Total users, stores, and ratings |
| `GET` | `/admin/users` | List users with search, role filter, sorting, and pagination |
| `POST` | `/admin/users` | Create a user with a selected role |
| `GET` | `/admin/users/:id` | Get user details and Store Owner rating summary |
| `GET` | `/admin/stores` | List stores with search, sorting, and pagination |
| `POST` | `/admin/stores` | Create a store and optionally assign an owner |
| `GET` | `/admin/stores/:id` | Get store details and rating summary |

Example users query:

```http
GET /admin/users?search=alex&role=USER&page=1&limit=10&sortBy=name&order=asc
```

Example create-user body:

```json
{
  "name": "Alexandra Catherine Johnson",
  "email": "alexandra@example.com",
  "address": "12 Example Road, Example City",
  "password": "Password!23",
  "role": "STORE_OWNER"
}
```

Example create-store body:

```json
{
  "name": "Central Market Store",
  "email": "hello@centralmarket.example",
  "address": "45 Market Street, Example City",
  "ownerId": "owner-user-uuid-or-null"
}
```

### Normal User endpoints

All store-browsing and rating endpoints below require the `USER` role.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/stores` | Browse/search stores and view the current user's rating |
| `GET` | `/stores/:id` | Get one store and the current user's rating |
| `GET` | `/ratings/my` | View the current user's rating history |
| `POST` | `/ratings` | Submit a rating |
| `PATCH` | `/ratings/:id` | Update the current user's rating |

Example store query:

```http
GET /stores?search=market&page=1&limit=12&sortBy=name&order=asc
```

Submit-rating body:

```json
{
  "storeId": "store-uuid",
  "rating": 5
}
```

Update-rating body:

```json
{
  "rating": 4
}
```

A user can submit only one rating for a given store. A repeated `POST` for the same user/store pair returns `409 Conflict`; use `PATCH` with the existing rating ID to update it.

### Store Owner endpoints

All Store Owner endpoints require the `STORE_OWNER` role. The backend identifies the owner's store from the authenticated account; the client cannot request another owner's store data.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/owner/dashboard` | Assigned store, average rating, and rating count |
| `GET` | `/owner/ratings` | Customers and ratings for the owner's store |

If no store is assigned, the dashboard returns an empty store result and zero ratings.

### Common query parameters

| Parameter | Description |
|---|---|
| `search` | Search supported name/address/email fields for the relevant listing |
| `role` | Filter Admin users by `ADMIN`, `USER`, or `STORE_OWNER` |
| `page` | 1-based page number; defaults to `1` |
| `limit` | Page size; defaults to `10` and is capped at `100` |
| `sortBy` | Sort field supported by the relevant endpoint |
| `order` | `asc` or `desc` |

Each endpoint supports only its documented search and sort fields. Unsupported sort fields fall back to the endpoint's default field.

### Response format

Successful responses use this general format:

```json
{
  "success": true,
  "message": "Optional message",
  "data": {}
}
```

Errors use:

```json
{
  "success": false,
  "message": "A useful error message"
}
```

Paginated list responses include a `pagination` object with `page`, `limit`, `total`, and `totalPages`.

## Validation and business rules

| Field | Rule |
|---|---|
| User name | 20–60 characters |
| Address | Required; maximum 400 characters |
| Password | 8–16 characters, at least one uppercase letter and one special character |
| Email | Valid email format; stored in lowercase; unique for users |
| Rating | Integer from 1 to 5 |
| Store name | 2–120 characters |

The user-name constraint follows the coding challenge. Store names use a separate 2–120 character validation.

The backend applies validation independently of the frontend. Passwords are stored as bcrypt hashes, and role permissions are checked on protected backend routes. Login requests are rate-limited; Helmet security headers and a configured frontend-origin CORS policy are enabled.

## Postman collection

The repository includes:

- `docs/RateStore.postman_collection.json`
- `docs/RateStore_Local.postman_environment.json`

Import both files into Postman, select the **RateStore Local** environment, and run the requests. The collection includes examples for authentication, Administrator, Normal User, and Store Owner endpoints. Log in as the relevant role before testing its protected endpoints. Postman uses the login cookie for subsequent requests; replace example IDs with IDs returned by your own API responses when needed.

## Project structure

```text
RateStore/
├── backend/
│   ├── prisma/
│   │   ├── migrations/       # Initial PostgreSQL migration
│   │   ├── schema.prisma     # Database models and relations
│   │   └── seed.ts           # Initial administrator seed
│   └── src/
│       ├── config/           # Environment configuration
│       ├── lib/              # Prisma client
│       ├── middleware/       # Authentication, roles, validation, errors
│       ├── modules/          # Auth, admin, stores, ratings, owner
│       └── utils/            # Shared helpers and validation
├── frontend/
│   └── src/
│       ├── api/              # Axios API client
│       ├── components/       # Reusable UI components
│       ├── context/          # Authentication context
│       ├── layouts/          # Shared dashboard layout
│       ├── pages/            # Auth and role-specific pages
│       └── types/            # Frontend types
├── docs/                     # Postman collection and environment
├── docker-compose.yml        # Local PostgreSQL service
└── README.md
```

## Implementation notes

- This repository is intended for local evaluation of the coding challenge. It is not a production deployment configuration.
- The Docker Compose PostgreSQL credentials and seeded administrator credentials are development examples. Change them before any public deployment.
- Before production use, configure HTTPS, production cookie settings, secure secret management, CSRF protection appropriate to the cookie-authentication setup, database backups, and automated tests.
- Store images, maps, payments, email notifications, and external rating services are outside the scope of this challenge and are not included.
