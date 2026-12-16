# Beginner MERN bookstore plan

**Status:** Draft design, revision 2  
**Interactive plan:** [plan-preview.json](../.dev-loop/plans/bookstore-mern-20261118/plan-preview.json)  
**Source:** User request in this chat on 2026-11-18. The workspace contains no application code yet.

## Goal and scope

Build a small bookstore where visitors can discover books and authors, customers can register and place simple orders, and administrators can manage the catalog. This teaches the main MERN skills through working features rather than a large architecture. The required MongoDB collections are `books`, `authors`, and `users`; the plan adds `orders` and a session collection.

The first version has **no payment gateway, shipping, stock reservation, reviews, image uploads, or email service**. Book covers and author photos use URL fields. Orders are recorded as `placed` without charging a customer. Demo prices use USD cents so arithmetic stays exact; the currency can be changed before implementation. The backend **must use Mongoose** for its MongoDB data models and queries, as requested in the follow-up.

## Project shape

```text
bookstore/
  client/                 React + Vite app
    src/pages/            route-level screens
    src/components/       reusable BookCard, forms, header
    src/context/          signed-in user and cart state
    src/lib/api.js        one small fetch helper
  server/                 Node + Express API
    src/models/           Mongoose models
    src/routes/           HTTP route declarations
    src/controllers/      request handlers
    src/middleware/       authentication, roles, errors
    src/seed/             development admin and sample catalog
  docs/                   setup and learning notes
```

Use **one application deployment**: Express serves `/api/*` and the built React files; MongoDB is its database. During development, Vite runs the client with an API proxy to Express. This is a modular monolith, with one backend process and no microservices. It is easier to run and debug than separate frontend/backend hosting. React Router handles pages; React state and `localStorage` hold a temporary cart. The API owns all permanent data and checks all permissions.

### Alternatives considered

| Decision | Selected for this plan | Alternative and trade-off |
| --- | --- | --- |
| Deployment | One Express app serving API and React build | Separate deployments require CORS and two hosting setups; useful later when teams or scale need it. |
| MongoDB data access | Mongoose schemas, models and queries; selected by the user | Native MongoDB driver would require more manual document validation and mapping. |
| Cart | React state persisted in `localStorage` | MongoDB cart survives devices but adds synchronization and more routes. |
| Authentication | `bcrypt` password hashes and server sessions in MongoDB; opaque HttpOnly cookie | Browser-held JWT needs token storage and refresh decisions. |
| Purchase | Place an order without payment or stock changes | Payment and inventory introduce external services and concurrency rules, better as a later project phase. |

The user fixed the MERN stack, required the three essential collections, and then selected Mongoose. The remaining choices are **proposed** for beginner scope.

## Workflows

| Outcome | Trigger and actions | Main failure or boundary |
| --- | --- | --- |
| Find books and authors (`S1`, `A1–A2`) | Visit catalog → search or page through books → open book → open linked author | Empty results, unknown book/author; inactive books stay hidden. |
| Create and access account (`S2`, `A3–A4`) | Register → sign in → use private features → sign out | Duplicate email, bad password, missing session. |
| Publish and update catalog (`S3`, `A4–A5`) | Admin adds author → adds book linked to author; later edits either record | Non-admin requests, invalid fields, missing author. |
| Place and review order (`S4`, `A4`, `A6–A8`) | Add to cart → change/remove items → checkout → view own orders | Anonymous checkout, inactive book, bad quantity, another user's order. |

The interactive report expands each workflow into 14 actions and their steps. The catalog owns book and author data; accounts owns identity and sessions; ordering owns cart and orders. Checkout reads current book data from catalog but never lets the browser choose a price. Admin account setup is a development seed task, not a public registration option.

## Backend plan

### 1. Set up the server

- Create `server/` with Node.js, Express, the `mongoose` package, environment configuration, scripts for development/start/test, and a health route.
- Connect to MongoDB before accepting requests. Keep the connection string and session secret in environment variables; commit only an `.env.example`.
- Add a consistent JSON error shape such as `{ "message": "...", "fields": { ... } }` and map invalid input to 400, missing records to 404, unauthenticated requests to 401, and forbidden actions to 403.

### 2. Define collections and indexes

| Collection | Main fields | Important rules |
| --- | --- | --- |
| `authors` | `name`, `bio`, `photoUrl`, timestamps | Name required. Books refer to authors by ObjectId. |
| `books` | `title`, `author` (Author ObjectId), `description`, `priceCents`, `coverUrl`, `genre`, `isActive`, timestamps | Title and author required; price is a nonnegative integer; `isActive` controls public visibility. Index title for search and author for author pages. |
| `users` | `name`, normalized `email`, `passwordHash`, `role` (`customer` or `admin`), timestamps | Unique email index. Registration always creates a customer. Never return `passwordHash` in API responses. |
| `orders` | `user` (User ObjectId), `items` (`bookId`, `title`, `unitPriceCents`, `quantity`), `totalCents`, `status: placed`, `createdAt` | At least one valid item. Server copies title and price at checkout and calculates the total. Index `(user, createdAt)`. |
| sessions | Opaque session key, server session data, expiry | Use a MongoDB session store with expiry cleanup. The browser receives only an HttpOnly session cookie. |

Define `Author`, `Book`, `User`, and `Order` as Mongoose schemas and models. Use Mongoose `ObjectId` references for the relationships above, schema validation for field constraints, indexes for unique email and common queries, and Mongoose model methods for API reads and writes. Populate the linked author when a book page needs author details. The session store may use its own MongoDB adapter.

The cart is **not** a MongoDB collection in version 1. Browser storage contains only book IDs and quantities. Displayed cart totals are estimates; checkout uses current database prices. If a book is inactive or missing, reject checkout and show which item needs attention.

### 3. Build the HTTP API

| Method and path | Purpose | Access |
| --- | --- | --- |
| `GET /api/books?q=&page=` | Active books, title search, page metadata | Public |
| `GET /api/books/:id` | Active book and author summary | Public |
| `GET /api/authors` | Author options for catalog navigation and forms | Public |
| `GET /api/authors/:id` | Author profile and active books | Public |
| `POST /api/auth/register` | Create a customer account | Public |
| `POST /api/auth/login` | Verify password and create session | Public |
| `GET /api/auth/me` | Return current signed-in user | Signed in |
| `POST /api/auth/logout` | End session | Signed in |
| `POST /api/admin/authors`, `PUT /api/admin/authors/:id` | Create/edit author | Admin |
| `POST /api/admin/books`, `PUT /api/admin/books/:id` | Create/edit book, including hide/show | Admin |
| `POST /api/orders` | Validate cart and place order | Customer |
| `GET /api/orders/me` | Return only current user's orders | Customer |

Use server-side field validation and Mongoose constraints. Escape search input before using a title regex, set a small page-size limit, and return stable paging metadata. Use `requireAuth` and `requireAdmin` middleware on protected routes. Seed a development admin from environment settings or a one-time local script; never let the public registration form choose `admin`.

### 4. Implement checkout carefully

The client sends `{ items: [{ bookId, quantity }] }`. The server obtains the user ID from the session, validates unique book IDs and positive integer quantities, loads active books, copies each title and current `priceCents`, calculates `totalCents`, and saves one order. Do not accept a client price or total. Return the created order; the client clears its cart only after success. Existing orders keep their original snapshots if the catalog price later changes.

## Frontend plan

### Pages and components

| Route | What the learner builds |
| --- | --- |
| `/` or `/books` | Catalog grid, title search, pagination, empty/loading/error states. |
| `/books/:id` | Book cover, description, price, author link, Add to cart. |
| `/authors/:id` | Author profile and their active books. |
| `/register`, `/login` | Forms with field messages and navigation after success. |
| `/cart` | Items, quantity controls, remove button, estimated total and checkout button. |
| `/orders` | Signed-in customer's order history using saved item snapshots. |
| `/admin/authors`, `/admin/books` | Admin forms and lists for create/edit operations. |

Start with a layout/header and a `BookCard`, then add route pages. A small `api.js` wrapper should send JSON, include cookies, parse errors, and avoid repeated fetch code. An account context keeps `/api/auth/me` state; a cart context keeps IDs and quantities in `localStorage`. Route guards improve navigation, while the Express middleware remains the authority for security. Use simple CSS with a responsive grid and accessible labels/buttons; no UI framework is necessary.

Each page should show loading, empty, validation, and server-error states where relevant. The checkout screen must explain that it **places an order without taking payment**. Clear the cart after the order API confirms success, then navigate to the order history or confirmation view.

## Beginner implementation sequence

| Task | Deliverable and dependency | Planned verification | State |
| --- | --- | --- | --- |
| DLP-01 | Server/client scaffold, MongoDB connection, sample seed and setup guide | Both development servers start; health route and sample data load | Draft |
| DLP-02 | Mongoose Author and Book schemas/models, public list/detail API, catalog pages (`S1`) | Search/page behavior, author links and not-found checks | Draft |
| DLP-03 | Mongoose User schema/model, registration/login/logout, session store and guards (`S2`) | Duplicate email, hash check, sign-in and 401/403 behavior | Draft |
| DLP-04 | Admin author/book forms and protected write API (`S3`) | Admin create/edit, invalid author and customer denial | Draft |
| DLP-05 | Cart state, checkout API, Mongoose Order schema/model and history page (`S4`) | Cart quantity, server total/snapshot, invalid book, ownership | Draft |
| DLP-06 | Integration polish, seed data, README and one essential browser journey | Fresh setup and catalog → login → checkout → history | Draft |

Each task should produce a usable slice before the next one. The API contract and collection rules above are the shared handoff between backend and frontend. A beginner can first run MongoDB locally, then build the backend endpoint, call it with an API client, add the React page, and check the listed behavior before moving on.

## Planned tests and completion checks

The plan report contains 20 **planned** cases for eight acceptance criteria. Unit checks cover input and cart rules. Integration checks cover Mongoose persistence, authentication, admin permissions, checkout totals, snapshots, and order ownership. One browser journey should verify that the built client and API work together. These checks are proposals; no application code or tests have run.

Completion means a new developer can follow the README to start MongoDB, seed sample data, run the app, browse books and authors, register/sign in, place an order, see only their own orders, and use an admin account to manage the catalog.

## Open decision before confirming the design

Confirm the proposed beginner scope and demo currency. The plan can be amended if this bookstore needs local currency, shipping information, payments, inventory tracking, or a different catalog/admin workflow. Implementation starts only under a later dev-loop-write or managed dev-loop request.
