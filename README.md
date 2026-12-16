# Paper Trail Books

A beginner-friendly full-stack bookstore built with the **MERN stack**:

- **MongoDB** stores authors, books, users, orders, and login sessions.
- **Express.js** provides the REST API.
- **React + Vite** provides the single-page web application.
- **Node.js** runs the server and project tools.
- **Mongoose** defines and validates MongoDB models.
- **shadcn/ui-style components + Tailwind CSS** provide the frontend design system.

The store intentionally does **not** process payments. Checkout records an order only, which keeps the example approachable for a beginner project.

## Features

### Customer experience

- Browse a paginated catalog of active books.
- Search books by title.
- View book details and author pages.
- Register, sign in, restore a session, and sign out.
- Add books to a browser cart and change quantities.
- Place an order and view only the signed-in user's order history.

### Catalog administration

- Create and update author profiles.
- Create and update books.
- Set a book as hidden while keeping it editable in the admin area.
- Access the admin workspace only with an `admin` user account.

## Requirements

Install these before starting:

- [Node.js](https://nodejs.org/) 20 or later
- npm (included with Node.js)
- A MongoDB Atlas cluster or a local MongoDB database

## Quick start

### 1. Install dependencies

```bash
npm install
```

### 2. Create your environment file

Copy `.env.example` to a new `.env` file in the project root.

PowerShell:

```powershell
Copy-Item .env.example .env
```

Git Bash:

```bash
cp .env.example .env
```

Open `.env` and provide your MongoDB connection string and a long random session secret.

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/
MONGODB_DB_NAME=bookstore
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
SESSION_SECRET=replace-with-a-long-random-value

ADMIN_NAME=Catalog Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace-with-a-strong-password
```

Never commit `.env`. It may contain database credentials and account passwords; it is already ignored by Git.

### 3. Seed example books

This adds a small catalog of sample authors and books. It is safe to run again because the seed script updates its own sample records rather than duplicating them.

```bash
npm run seed
```

### 4. Create the administrator account

Set `ADMIN_NAME`, `ADMIN_EMAIL`, and an `ADMIN_PASSWORD` with at least eight characters in `.env`, then run:

```bash
npm run seed:admin
```

You can run this command again to update that administrator account.

### 5. Start the application

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in a browser. The Express API runs at `http://localhost:5000`.

## Available commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start React and Express together with file watching. |
| `npm run dev:client` | Start only the Vite React app. |
| `npm run dev:server` | Start only the Express API with Node watch mode. |
| `npm run build` | Create a production frontend build in `client/dist`. |
| `npm start` | Start the Express API without watch mode. |
| `npm run seed` | Add or update the sample catalog. |
| `npm run seed:admin` | Create or update the configured admin account. |

## Project structure

```text
Bookstore/
├── client/
│   ├── src/
│   │   ├── auth/          # Login state and session-aware React context
│   │   ├── cart/          # Browser cart React context
│   │   ├── components/    # Layout, book cards, route guards, UI primitives
│   │   ├── pages/         # Catalog, account, admin, cart, and order pages
│   │   ├── lib/           # Shared frontend utilities
│   │   └── styles.css     # Tailwind theme and global styles
│   └── vite.config.js
├── server/
│   └── src/
│       ├── controllers/   # Route request/response logic
│       ├── middleware/    # Authentication and admin guards
│       ├── models/        # Mongoose schemas
│       ├── routes/        # Express route definitions
│       ├── app.js         # Express app, CORS, sessions, API mounting
│       ├── seed.js        # Sample authors and books
│       └── seedAdmin.js   # Administrator setup
├── api_docs.md            # Detailed model and REST API reference
├── components.json        # shadcn component configuration
├── .env.example           # Safe environment variable template
└── package.json
```

## Frontend design system

The React frontend uses Tailwind CSS and a local shadcn-compatible component setup. Reusable UI primitives live in `client/src/components/ui`, including buttons, cards, inputs, alerts, tabs, badges, and loading skeletons.

The shadcn configuration is stored in `components.json`. The Vite alias `@` points to `client/src`, so component imports can use paths such as:

```jsx
import { Button } from '@/components/ui/button';
```

## API overview

The API base URL is `http://localhost:5000/api` during development.

| Area | Example endpoint | Access |
| --- | --- | --- |
| Health | `GET /health` | Public |
| Catalog | `GET /books?q=earth&page=1` | Public |
| Authors | `GET /authors/:id` | Public |
| Account | `POST /auth/register` | Public |
| Current user | `GET /auth/me` | Signed in |
| Orders | `POST /orders`, `GET /orders/me` | Signed in |
| Admin catalog | `POST /admin/books` | Admin only |

For request bodies, response shapes, all routes, validation rules, model fields, and error responses, read [api_docs.md](api_docs.md).

## How authentication works

1. A user registers or signs in with email and password.
2. The server hashes passwords with `bcryptjs`; plain-text passwords are never stored.
3. Express creates a server-side session stored in MongoDB through `connect-mongo`.
4. The browser receives the HTTP-only `papertrail.sid` cookie.
5. Protected API routes check the session before returning user, order, or admin data.

Admin access is determined by `user.role === "admin"`. Use `npm run seed:admin` to create the first admin account.

## Beginner notes

- Money is stored as integer cents (`priceCents`) to avoid decimal rounding errors.
- The checkout route ignores prices sent by the browser. It reads the current title and price from MongoDB, calculates the total on the server, then stores order-item snapshots.
- Hidden books remain available in the admin workspace but are excluded from the public catalog and checkout.
- The cart is kept in the browser, while completed orders are saved in MongoDB.
- Automated tests were intentionally not implemented because they were excluded from this project's requested scope.

## Troubleshooting

### The server says `MONGODB_URI is required`

Create `.env` from `.env.example` and add a valid MongoDB connection string.

### The page loads but API requests fail

Confirm that `npm run dev` is still running and that `CLIENT_ORIGIN` is `http://localhost:5173`. You can check the server at [http://localhost:5000/api/health](http://localhost:5000/api/health).

### I cannot open the catalog admin page

Sign in with the email and password configured in `ADMIN_EMAIL` and `ADMIN_PASSWORD`, after running `npm run seed:admin`.

### I see an empty catalog

Run `npm run seed`, then refresh the browser.
