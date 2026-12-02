# 03 - Server (`server/`)

Pattern used everywhere: **route -> (middleware) -> controller -> SQL**.
- A **route** says "this URL + verb runs this function".
- A **controller** holds the logic and SQL.
- **Middleware** does shared checks (login, admin).

Why this split? Each file has one job, so it's easy to find things: "where is login?" -> `authRoutes.js` + `authController.js`.

## Startup files

### `server.js`
```js
require('dotenv').config();     // load .env FIRST so process.env is filled
const app = require('./src/app');
const PORT = process.env.PORT || 5000;   // fallback if PORT not set
app.listen(PORT, ...);
```
`dotenv` must run before anything reads `process.env` (e.g. `db.js`, the JWT secret).

### `src/app.js`
1. `app.use(cors())` - allow the React origin.
2. `app.use(express.json())` - parse JSON bodies into `req.body`.
3. Mount routers:
   - `/api/auth` -> authRoutes
   - `/api` -> skillRoutes (gives `/api/skills`, `/api/my-skills`, `/api/matches`)
   - `/api/requests`, `/api/contact`, `/api/admin`
The `/api` prefix separates API URLs from page URLs and allows other versions later.

### `src/config/db.js`
Creates **one** `mysql2/promise` pool from the `.env` values (`waitForConnections`, `connectionLimit: 10`) and exports it. Controllers do `const db = require('../config/db')` and `await db.query(sql, [values])`. A query returns `[rows, fields]`, so code writes `const [rows] = await db.query(...)`. For INSERT/UPDATE/DELETE the first item is a result object (`insertId`, `affectedRows`).

## Middleware

### `verifyToken.js` - "are you logged in?"
1. Read `req.headers.authorization`. Missing -> `401 Please login first`.
2. `header.split(' ')[1]` takes the part after `Bearer `.
3. `jwt.verify(token, JWT_SECRET)` throws if the token is fake, edited or expired -> caught -> `401 Invalid token, please login again`.
4. On success: `req.user = { id, role }` and `next()`. Controllers then trust `req.user.id`, **never** an id sent by the client.

### `isAdmin.js` - "are you an admin?"
Runs after `verifyToken` (it needs `req.user`). If `role !== 'admin'` -> `403 Only admin can do this`.
**401 vs 403**: 401 = we don't know who you are; 403 = we know you, and you're not allowed.

## Routes (which routes need what)

| File | Route | Middleware |
|------|-------|-----------|
| authRoutes | POST `/register`, POST `/login` | none (public) |
| | GET `/me` | verifyToken |
| skillRoutes | GET `/skills`, `/my-skills`, `/matches`; POST `/my-skills`; DELETE `/my-skills/:id` | verifyToken |
| requestRoutes | POST `/`, GET `/`, PUT `/:id` | verifyToken |
| contactRoutes | POST `/` | none (visitors can write to us) |
| adminRoutes | GET `/users`, DELETE `/users/:id` | verifyToken **then** isAdmin |

## Controllers

### `authController.js`
**makeToken(user)** - `jwt.sign({id, role}, JWT_SECRET, {expiresIn:'1h'})`. Only id and role go inside (not the email or password) because the payload is readable by anyone.

**register**
1. Required-field check -> 400.
2. `password.length < 6` -> 400.
3. Look up the email; if found -> 400 "Email is already registered". (The `UNIQUE` constraint is the final safety net; this check gives a friendly message.)
4. `bcrypt.hash(password, 10)`.
5. INSERT with role hard-coded `'student'` - **role is never read from `req.body`**, otherwise anyone could send `role:"admin"`.
6. Reply `201` with `{token, user}` so the user is logged in right after registering.

**login**
1. Required fields -> 400.
2. Find user by email. Not found -> `401 Wrong email or password`.
3. `bcrypt.compare`. Mismatch -> the **same** message. *Why identical?* So attackers can't tell whether an email exists.
4. Build `user` **without** `password_hash`; return `{token, user}`.

**me** - returns the current user from DB by `req.user.id` (404 if the account was deleted meanwhile). The React app doesn't currently call it; it's available for checking a token.

### `skillController.js`
- **getSkills** - all skills ordered by name (feeds the dropdown).
- **getMySkills** - `user_skills JOIN skills` for `req.user.id`; returns `{id, type, skill_name}`. The `id` is the *user_skills row id* (used for deleting).
- **addMySkill** - validates `skill_id` present and `type` is exactly `teach` or `learn`; checks duplicate (friendly message); inserts with `req.user.id`. The user id comes from the token, so you can only add to **your own** list.
- **deleteMySkill** - `DELETE ... WHERE id = ? AND user_id = ?`. The extra `user_id` condition stops user A deleting user B's row by guessing ids (an "IDOR" attack).
- **getMatches** - the self-join described in `02-database.md`.

### `requestController.js`
- **sendRequest** - needs `to_user_id` and `skill_id`; blocks sending to yourself; blocks an identical request (same from, to, skill) that already exists; inserts (`status` defaults to `pending`). `from_user_id` is `req.user.id` from the token, so you can't send as someone else.
- **getRequests** - two queries: requests I **sent** (join the *receiver's* name) and **received** (join the *sender's* name). Both return `other_name`, `skill_name`, `status`, and `other_email` only when accepted. Reply `{sent, received}`.
- **updateRequest** - status must be `accepted` or `rejected`. `UPDATE ... WHERE id = ? AND to_user_id = ?`: if `affectedRows === 0` either the request doesn't exist or it isn't yours -> `403`. This one query does both the lookup and the permission check (only the **receiver** can answer).

### `adminController.js`
- **getUsers** - `id, name, email, role` (never the hash).
- **deleteUser** - refuses if `req.params.id == req.user.id` (an admin deleting themselves would lock everyone out). Then `DELETE FROM users` - cascades clean the rest. (`==` is used on purpose: the URL param is a string, the token id is a number.)

### `contactController.js`
Checks name/email/message, inserts into `contact_messages`, returns 201.

## Error handling pattern
Every controller wraps its body in `try { ... } catch (err) { console.log(err); res.status(500).json({message:'Something went wrong'}) }`. The user gets a generic message (no stack trace or SQL leaked), the developer sees the real error in the terminal.
Validation errors use `400`, auth errors `401`/`403`, and every response has a `message` field the React pages display.

## Known gaps (be honest in the viva)
- No check that `to_user_id`/`skill_id` really exist or that that person actually teaches the skill; bad ids cause a foreign-key error -> `500`.
- A rejected request can't be sent again (the duplicate check ignores status).
- `deleteMySkill` says "Skill removed" even if nothing matched.
- `cors()` allows every origin; no rate limiting on login; JWT secret strength depends on `.env`.
- No automated tests.
