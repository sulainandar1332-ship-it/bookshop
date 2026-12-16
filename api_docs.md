# Paper Trail Books API documentation

Base URL during local development: `http://localhost:5000/api`

The API uses JSON request and response bodies. Authentication is session-cookie based: a successful registration or login sets the `papertrail.sid` HTTP-only cookie. Send requests with credentials enabled from the frontend.

## Data models

All models are Mongoose schemas stored in MongoDB. Every top-level model includes Mongoose-managed `createdAt` and `updatedAt` timestamps.

### Author

| Field | Type | Rules |
| --- | --- | --- |
| `_id` | ObjectId | MongoDB identifier |
| `name` | String | Required, trimmed, maximum 120 characters; indexed |
| `bio` | String | Trimmed, maximum 2,000 characters; defaults to `""` |
| `photoUrl` | String | Trimmed; defaults to `""` |

### Book

| Field | Type | Rules |
| --- | --- | --- |
| `_id` | ObjectId | MongoDB identifier |
| `title` | String | Required, trimmed, maximum 200 characters; indexed |
| `author` | ObjectId | Required reference to an `Author`; indexed |
| `description` | String | Trimmed, maximum 5,000 characters; defaults to `""` |
| `priceCents` | Number | Required non-negative integer, stored in cents |
| `coverUrl` | String | Trimmed; defaults to `""` |
| `genre` | String | Trimmed, maximum 80 characters; defaults to `""` |
| `isActive` | Boolean | Defaults to `true`; inactive books are hidden from public catalog routes |

### User

| Field | Type | Rules |
| --- | --- | --- |
| `_id` | ObjectId | MongoDB identifier |
| `name` | String | Required, trimmed, maximum 120 characters |
| `email` | String | Required, lowercased, trimmed, unique, maximum 254 characters |
| `passwordHash` | String | Required bcrypt password hash; excluded from normal query results |
| `role` | String | `customer` (default) or `admin` |

Plain-text passwords are never stored in the database or returned by the API.

### Order

| Field | Type | Rules |
| --- | --- | --- |
| `_id` | ObjectId | MongoDB identifier |
| `user` | ObjectId | Required reference to the customer `User`; indexed with `createdAt` |
| `items` | Array of order items | Required; must contain at least one item |
| `totalCents` | Number | Required non-negative integer |
| `status` | String | Currently only `placed`; defaults to `placed` |

Each order item is a snapshot, not a live book reference:

| Field | Type | Rules |
| --- | --- | --- |
| `bookId` | ObjectId | Required reference to the selected `Book` |
| `title` | String | Required title at checkout time |
| `unitPriceCents` | Number | Required non-negative price at checkout time |
| `quantity` | Number | Required integer of at least `1` |

## Authentication and authorization

| Access level | Meaning |
| --- | --- |
| Public | No account required |
| Signed in | Valid `papertrail.sid` session cookie required |
| Admin | Signed-in user with `role: "admin"` required |

Sessions last seven days, are HTTP-only, and use `SameSite=Lax`. In production, the cookie is marked `Secure`.

## Routes

### Health

| Method | Path | Access | Description |
| --- | --- | --- |
| `GET` | `/health` | Public | Returns `{ "status": "ok" }`. |

### Public catalog

| Method | Path | Access | Description |
| --- | --- | --- |
| `GET` | `/books` | Public | Lists active books. Optional query: `q` searches book titles case-insensitively; `page` is a positive whole number. Twelve books are returned per page. |
| `GET` | `/books/:id` | Public | Returns one active book and its author details. |
| `GET` | `/authors` | Public | Lists author IDs and names. |
| `GET` | `/authors/:id` | Public | Returns an author and that author's active books. |

`GET /books` response shape:

```json
{
  "items": [{
    "id": "book-id",
    "title": "Example Book",
    "priceCents": 1599,
    "coverUrl": "https://example.com/cover.jpg",
    "genre": "Fiction",
    "author": { "id": "author-id", "name": "Example Author" }
  }],
  "page": 1,
  "pageSize": 12,
  "totalItems": 1,
  "totalPages": 1
}
```

### Account

| Method | Path | Access | Request body | Description |
| --- | --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | `name`, `email`, `password` | Creates a customer account and starts a session. Name: 2–120 characters; password: at least 8 characters. |
| `POST` | `/auth/login` | Public | `email`, `password` | Starts a session for an existing account. |
| `GET` | `/auth/me` | Signed in | — | Returns the current user. |
| `POST` | `/auth/logout` | Signed in | — | Ends the current session; returns `204 No Content`. |

Successful account responses use:

```json
{
  "user": {
    "id": "user-id",
    "name": "Ada Reader",
    "email": "ada@example.com",
    "role": "customer"
  }
}
```

### Admin catalog

Every route in this group requires an admin account.

| Method | Path | Request body | Description |
| --- | --- | --- | --- |
| `GET` | `/admin/authors` | — | Lists full author records. |
| `POST` | `/admin/authors` | `name`, `bio`, `photoUrl` | Creates an author. `photoUrl`, when supplied, must be an HTTP(S) URL. |
| `PUT` | `/admin/authors/:id` | `name`, `bio`, `photoUrl` | Replaces editable fields of an author. |
| `GET` | `/admin/books` | — | Lists all books, including hidden books. |
| `POST` | `/admin/books` | `title`, `authorId`, `description`, `priceCents`, `coverUrl`, `genre`, `isActive` | Creates a book. `priceCents` must be a non-negative integer and `isActive` must be boolean. |
| `PUT` | `/admin/books/:id` | Same as create book | Replaces editable fields of a book. |

Create routes return `201 Created`; update and list routes return `200 OK`.

### Orders

Every route in this group requires a signed-in customer or admin account.

| Method | Path | Request body | Description |
| --- | --- | --- | --- |
| `POST` | `/orders` | `{ "items": [{ "bookId": "...", "quantity": 1 }] }` | Creates an order from active catalog books. |
| `GET` | `/orders/me` | — | Lists the signed-in user's orders, newest first. |

Checkout accepts 1–20 distinct book IDs. Each quantity must be a whole number from 1–99. The server reads the current book title and price itself, rejects inactive or missing books, calculates the total, and stores item snapshots. It does not take payment.

`POST /orders` returns `201 Created` with:

```json
{
  "order": {
    "id": "order-id",
    "status": "placed",
    "totalCents": 3198,
    "createdAt": "2026-11-20T00:00:00.000Z",
    "items": [{
      "bookId": "book-id",
      "title": "Example Book",
      "unitPriceCents": 1599,
      "quantity": 2
    }]
  }
}
```

## Errors

All handled errors use this shape:

```json
{ "message": "Human-readable explanation." }
```

Common status codes are `400` for invalid input, `401` for no valid session, `403` for non-admin access to admin routes, `404` for missing public records, `409` for an already-registered email address, and `500` for unexpected server errors.
