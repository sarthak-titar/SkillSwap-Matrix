# CDAC SkillSwap - The Complete Project Guide

> One file. Read it top to bottom and you will understand every file, every line that matters, how the pieces connect, and **why** each decision was made - as if you had built it yourself.

---

## How this guide is organised

The guide follows **the order in which the project was actually built** (the same order as the steps in `PROGRESS.md`). That order is not random - each step needs the one before it:

| Part | What | Why in this order |
|---|---|---|
| 1 | The idea and the plan | You cannot code what you have not defined |
| 2 | The architecture (big picture) | So every later file has a place in your head |
| 3 | Project setup and tools | Folders, packages, `.env` |
| 4 | The database | Everything else reads and writes data, so tables come first |
| 5 | The server skeleton | `server.js`, `app.js`, `db.js` |
| 6 | Authentication (server) | Almost every other feature needs "who is calling?" |
| 7 | The client skeleton | `index.html`, `main.jsx`, `App.jsx`, Navbar, CSS |
| 8 | Login and Register (client) | Connects the client to the auth we just built |
| 9 | Skills (server + client) | First "real" feature |
| 10 | Matches | The core idea of the product |
| 11 | Requests | The social part: ask, accept, reject |
| 12 | Admin | Role-based access |
| 13 | About, Contact, Home, 404 | Simple pages |
| 14 | The whole system in motion | End-to-end flows and a security map |
| 15 | Limitations and viva Q&A | What to say when asked "what would you improve?" |
| 16 | Glossary | Quick reminders |

**Reading tip:** every code block shows the *real* code from the project. Explanations come right after it. "Concept" boxes explain an idea the first time it appears.

---

# PART 1 - The idea and the plan

## 1.1 The problem
In a CDAC batch, every student is strong in some modules (say Java) and weak in others (say MySQL). Someone sitting two seats away is probably the opposite. There is no easy way to find each other.

## 1.2 The solution
A website where a student:
1. adds the skills they can **teach**,
2. adds the skills they want to **learn**,
3. sees **matches** - students who teach what they want to learn,
4. sends a **request** to a match,
5. and the other student **accepts or rejects**. Once accepted, they can see each other's email to arrange a session.

## 1.3 Roles
- **student** - the normal user.
- **admin** - everything a student can do, plus view all users and delete a student.

## 1.4 Features (from `PLAN.md`)
1. Register and login (password hashing, JWT token)
2. Logout
3. My Skills: add and remove skills (teach / learn)
4. Matches
5. Requests: send, see sent/received, accept/reject
6. Admin: list and delete users
7. About and Contact pages (contact form saves to the database)

## 1.5 Deliberate decision: keep the code simple
`CLAUDE.md` says the code is written "like a beginner student who learned web development for about 9 days". That is a design rule, not an accident:
- simple variable names (`user`, `result`, `skillId`),
- a plain comment above each block,
- only `const/let`, normal functions, `async/await` with `try/catch`, `if`, and `map`,
- no classes, no custom hooks, no TypeScript, no helper abstractions,
- raw SQL with `?` placeholders written inside the controllers,
- validation = a missing-field check plus basic messages.

**Why?** A team that must *explain* every line is better served by code that reads like plain English than by clever code. Repeating a bit of code between pages is accepted in return for readability.

## 1.6 The build order (what "we started coding" looked like)
This is straight from `PROGRESS.md`:
1. Database schema + seed data loaded in MySQL
2. Server: register, login, `/auth/me`, `verifyToken`, `isAdmin`
3. Client: Login, Register, Navbar using `localStorage`
4. Skills: API + My Skills page
5. Matches: API + Matches page
6. Requests: API + Requests page
7. Admin: API + Admin page
8. About, Contact + `/contact`
9. Click through the demo in the browser and tidy the CSS

**Pattern:** for each feature we built *database -> API -> page*, then tested it before moving on. Always have something that runs.

---

# PART 2 - The architecture (the big picture)

## 2.1 Three tiers

```
┌──────────────────────────┐
│  BROWSER                 │   React app served by Vite on port 5173
│  pages, buttons, forms   │
└────────────┬─────────────┘
             │  HTTP requests with JSON (axios)
             │  header:  Authorization: Bearer <token>
             ▼
┌──────────────────────────┐
│  EXPRESS SERVER          │   Node.js API on port 5000
│  routes → middleware     │
│        → controllers     │
└────────────┬─────────────┘
             │  SQL queries (mysql2 connection pool)
             ▼
┌──────────────────────────┐
│  MYSQL DATABASE          │   database "skillswap", 5 tables
└──────────────────────────┘
```

**Why three separate tiers?**
- **Never trust the browser.** Anyone can open developer tools and change JavaScript, hide or show buttons, and send any request they like. So every *rule* (who may delete what) must be enforced on the **server**. The React code only makes things pleasant.
- **Only the server talks to the database**, so the database password never reaches a user's computer.
- **Separation:** you could swap React for another front end without touching the database.

## 2.2 Two servers run during development
- `client` -> `npm run dev` -> Vite dev server, port **5173**. It serves the React app.
- `server` -> `npm run dev` -> Express API, port **5000**.

Because they are on different ports, they are different **origins**, which matters for CORS (explained in Part 5).

## 2.3 Inside the server: routes -> middleware -> controllers

```
request  →  app.js  →  router (URL + verb)  →  middleware  →  controller  →  SQL  →  response
```

- **Route**: "when someone sends `POST /api/requests`, run this function".
- **Middleware**: a gatekeeper that runs *before* the controller (is the user logged in? is the user an admin?).
- **Controller**: the actual work and the SQL.

**Why split routes from controllers?** One file = one job. Routes files are tiny maps of URL -> function. Controllers hold logic. When you ask "where is login handled?" you know to look in `authRoutes.js` then `authController.js`.

## 2.4 The journey of one request (memorise this)
A logged-in student opens the **Matches** page:

1. `Matches.jsx` runs `api.get('/matches', { headers: { Authorization: 'Bearer ' + token } })`.
2. The browser sends `GET http://localhost:5000/api/matches` with that header.
3. `app.js`: `cors()` approves the cross-origin call, `express.json()` is ready to parse a body (none here), and the path starts with `/api`, so `skillRoutes` handles it.
4. `skillRoutes.js` finds `router.get('/matches', verifyToken, controller.getMatches)`. `verifyToken` runs first.
5. `verifyToken.js` reads the header, verifies the JWT signature and expiry, and stores `req.user = { id, role }`. Then calls `next()`.
6. `skillController.getMatches` runs a SQL query with `req.user.id` and replies `res.json(rows)`.
7. Back in React, `setMatches(response.data)` updates state; React re-renders the table.

Almost every feature in the app is a variation of these seven steps.

## 2.5 Folder map

```
cdac-skillswap/
├─ client/                      React app
│  ├─ index.html                the single HTML page
│  ├─ vite.config.js            Vite settings
│  ├─ package.json
│  └─ src/
│     ├─ main.jsx               entry point
│     ├─ App.jsx                layout + routes
│     ├─ index.css              all styles
│     ├─ services/api.js        shared axios instance
│     ├─ components/            Navbar.jsx, Footer.jsx
│     └─ pages/                 Home, About, Contact, Login, Register,
│                               MySkills, Matches, Requests, Admin, NotFound
├─ server/                      Express API
│  ├─ server.js                 starts the server
│  ├─ .env / .env.example       secrets and settings
│  └─ src/
│     ├─ app.js                 builds the Express app
│     ├─ config/db.js           MySQL pool
│     ├─ routes/                auth, skill, request, contact, admin
│     ├─ controllers/           auth, skill, request, contact, admin
│     └─ middleware/            verifyToken.js, isAdmin.js
├─ database/                    schema.sql, seed.sql
├─ docs/                        documentation
├─ README.md  PLAN.md  PROGRESS.md  CLAUDE.md
```

---

# PART 3 - Setup and tools

## 3.1 Creating the two projects
- `server/`: `npm init`, then installed `express mysql2 bcrypt jsonwebtoken cors dotenv` and (dev only) `nodemon`.
- `client/`: created with Vite's React template, then installed `react-router-dom` and `axios`.

## 3.2 Every package and why it exists

**Server (`server/package.json`)**

| Package | Job | Why this one |
|---|---|---|
| `express` (v5) | Web framework: routing + middleware | Minimal and the standard for Node |
| `mysql2` | MySQL driver | Supports Promises (`async/await`), placeholders, pools |
| `bcrypt` | Password hashing | Slow + salted by design |
| `jsonwebtoken` | Create and verify JWTs | Stateless login |
| `cors` | Adds CORS headers | Lets the browser accept responses from port 5000 on a page from port 5173 |
| `dotenv` | Loads `.env` into `process.env` | Keeps secrets out of code |
| `nodemon` (dev) | Restarts server when a file changes | Convenience |

Scripts: `"start": "node server.js"` (production) and `"dev": "nodemon server.js"` (development).

**Client (`client/package.json`)**

| Package | Job |
|---|---|
| `react`, `react-dom` | The UI library and the code that puts it in the browser |
| `react-router-dom` | Multiple "pages" in a single-page app |
| `axios` | HTTP requests to the API |
| `vite`, `@vitejs/plugin-react` (dev) | Dev server + build tool, JSX support |

`"type": "module"` in the client means files use `import ... from` syntax (ES modules). The server has no such line, so it uses `require(...)` (CommonJS). **That is why the two sides look slightly different** - same language, two module systems.

Scripts: `dev` (start Vite), `build` (production bundle), `preview` (serve the build).

## 3.3 Environment variables (`server/.env`)
```
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=skillswap
JWT_SECRET=change_this_to_a_long_random_string
```
- `.env` holds real values and is listed in `.gitignore` so it never gets uploaded to GitHub.
- `.env.example` is committed: it shows teammates *which* variables to create.
- `JWT_SECRET` is the key used to **sign** tokens. If someone learns it, they can forge tokens for any user - including admin. That is why it must be long, random, and secret.

## 3.4 `.gitignore`
Root and each folder ignore `node_modules/` (huge, reinstallable with `npm install`), `.env` (secrets), `dist/` (build output) and `*.log`.

## 3.5 Running everything
1. Start MySQL.
2. `mysql -u root -p < database\schema.sql` then `< database\seed.sql`.
3. `cd server && npm run dev`  (port 5000).
4. `cd client && npm run dev`  (port 5173).
5. Open `http://localhost:5173`.

Sample logins: admin `admin@skillswap.test` / `Admin@123`; students `aarav@`, `diya@`, `rohan@`, `sneha@skillswap.test` / `Student@123`.

---

# PART 4 - The database (Step 1)

We start here because every feature reads or writes data.

> **Concept - relational database.** Data lives in *tables* (like spreadsheets). Each row has an `id`. Tables link by storing another table's `id`. That link is a **foreign key**, and the database *enforces* it.

## 4.1 `database/schema.sql`

```sql
DROP DATABASE IF EXISTS skillswap;
CREATE DATABASE skillswap;
USE skillswap;
```
Starts from scratch every time. **Convenient** for development (reset in one command); **dangerous** on real data because it deletes everything.

### Table `users`
```sql
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('student', 'admin') NOT NULL DEFAULT 'student'
);
```
- `id INT AUTO_INCREMENT PRIMARY KEY` - MySQL numbers the rows 1, 2, 3...; the id uniquely identifies a user and travels inside the JWT.
- `email ... UNIQUE` - the database itself refuses two accounts with one email.
- `password_hash` - **never the real password**. bcrypt output is about 60 characters; 255 gives headroom.
- `role ENUM(...)` - only `student` or `admin` can exist. `DEFAULT 'student'` means forgetting to set it is safe.

### Table `skills`
```sql
CREATE TABLE skills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);
```
A fixed catalogue (HTML, CSS, JavaScript, React, Node.js, MySQL, Java, Python). **Why a table instead of letting users type skills?** With free text, "java", "Java " and "JAVA" would be three different skills and matching would break. With ids, matching is exact.

### Table `user_skills` (the junction table)
```sql
CREATE TABLE user_skills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  skill_id INT NOT NULL,
  type ENUM('teach', 'learn') NOT NULL,
  UNIQUE (user_id, skill_id, type),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
);
```
> **Concept - many-to-many.** A user has many skills, and a skill belongs to many users. You cannot put that in either table, so you create a third table where **each row is one pairing**: "user 2 + skill 7 + teach".

- `type` says whether this pairing means *teach* or *learn*.
- `UNIQUE (user_id, skill_id, type)` - the same user cannot add "Java / teach" twice. (The same user *can* have "Java / teach" and "Java / learn" - different `type`.)
- `FOREIGN KEY ... REFERENCES users(id)` - `user_id` must be a real user. The database rejects a row pointing to nobody.
- `ON DELETE CASCADE` - if the user (or skill) is deleted, these rows vanish automatically. That is why the admin's "delete user" is a single query.

### Table `requests`
```sql
CREATE TABLE requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  from_user_id INT NOT NULL,
  to_user_id INT NOT NULL,
  skill_id INT NOT NULL,
  status ENUM('pending', 'accepted', 'rejected') NOT NULL DEFAULT 'pending',
  FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (to_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
);
```
"`from_user_id` asks `to_user_id` to teach `skill_id`". `users` is referenced **twice** (sender and receiver) - two different roles of the same table. A new request starts as `pending`.

### Table `contact_messages`
```sql
CREATE TABLE contact_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  message TEXT NOT NULL
);
```
Stand-alone: a visitor does not need an account to contact us, so there is no foreign key.

### ER diagram
```
 users 1 ──< user_skills >── 1 skills
   │                           │
   ├──< requests.from_user_id  │
   ├──< requests.to_user_id    │
   └────────  requests.skill_id┘

 contact_messages   (no links)
```

## 4.2 `database/seed.sql` - sample data
```sql
INSERT INTO users (id, name, email, password_hash, role) VALUES
  (1, 'Admin User', 'admin@skillswap.test', '$2b$10$...', 'admin'),
  (2, 'Aarav Sharma', ..., 'student'), (3, 'Diya Patil', ...), (4, 'Rohan Mehta', ...), (5, 'Sneha Kulkarni', ...);
```
- The long `$2b$10$...` strings are **bcrypt hashes** of `Admin@123` and `Student@123`. (`$2b` = algorithm version, `10` = cost, the rest = salt + hash.) Because they are real hashes, you can log in with those passwords through the normal login code.
- **The admin exists only here.** Registration can only make students, so there is no way to become admin through the website.

```sql
INSERT INTO user_skills (user_id, skill_id, type) VALUES
  (2, 7, 'teach'), (2, 6, 'learn'),      -- Aarav teaches Java, wants MySQL
  (3, 6, 'teach'), (3, 7, 'learn'),      -- Diya teaches MySQL, wants Java
  (4, 4, 'teach'), (4, 1, 'teach'), (4, 7, 'learn'),   -- Rohan teaches React+HTML, wants Java
  (5, 1, 'teach'), (5, 5, 'learn'), (5, 4, 'learn');   -- Sneha teaches HTML, wants Node.js+React
```
The data is designed for the demo: **Aarav and Diya match each other perfectly**; Sneha wants React and Rohan teaches it.

```sql
INSERT INTO requests (...) VALUES (2, 3, 6, 'pending'), (5, 4, 4, 'accepted');
```
Two example requests so the Requests page is not empty on first login.

---

# PART 5 - The server skeleton (Step 2, part 1)

## 5.1 `server/server.js` - the starting point
```js
require('dotenv').config();
const app = require('./src/app');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
```
Line by line:
1. `require('dotenv').config()` - reads `.env` and fills `process.env`. It is the **first** line on purpose: other files (like `db.js` and the JWT code) read `process.env`, and it must be filled before they do.
2. `require('./src/app')` - imports the configured Express app.
3. `process.env.PORT || 5000` - use `PORT` from `.env`, otherwise 5000.
4. `app.listen(...)` - opens the port and starts waiting for requests. The callback prints a message so you know it worked.

**Why is this separate from `app.js`?** `app.js` *builds* the app; `server.js` *starts* it. The split is a normal convention that also lets the app be imported for testing without opening a port.

## 5.2 `server/src/config/db.js` - the database connection
```js
const mysql = require('mysql2/promise');
require('dotenv').config();

// One shared connection pool for the whole app
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

module.exports = pool;
```
- `mysql2/promise` - the Promise version, so we can write `await db.query(...)`.
- `createPool` - **a pool** keeps up to 10 open connections and lends one to each query. Opening a new connection per query is slow; the pool reuses them.
- `waitForConnections: true` - if all 10 are busy, wait instead of failing.
- `module.exports = pool` - Node caches `require` results, so every controller that does `require('../config/db')` receives **the same pool**.

> **Concept - how to read query results.** `await db.query(sql, [values])` returns `[rows, fields]`. We write `const [rows] = await db.query(...)` to take only the first part. For `SELECT`, `rows` is an array of objects. For `INSERT/UPDATE/DELETE` the first part is a result object with `insertId` (new row id) and `affectedRows` (how many rows changed).

> **Concept - SQL injection and `?` placeholders.** If code builds SQL by joining strings, a user could type SQL into a form field and run it. Writing `WHERE email = ?` with `[email]` sends the value *separately* from the SQL text; it is always treated as data, never as commands. **Every query in this project uses placeholders.** (Note: `mysql2`'s `query` method escapes values on the client side before sending; `execute` uses true server-side prepared statements. Both are safe from injection when you use `?`.)

## 5.3 `server/src/app.js` - building the app
```js
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const skillRoutes = require('./routes/skillRoutes');
const requestRoutes = require('./routes/requestRoutes');
const contactRoutes = require('./routes/contactRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

// allow the React app to call this server
app.use(cors());
// read JSON from request body
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api', skillRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);

module.exports = app;
```
- `app.use(cors())` - **CORS** (Cross-Origin Resource Sharing). Browsers block a page from `localhost:5173` from reading a response from `localhost:5000` (different port = different origin) unless the server says it is allowed. `cors()` adds those headers. It also answers the browser's automatic "preflight" `OPTIONS` check, which the browser sends before requests that carry an `Authorization` header or JSON content type. With no options it allows every origin - fine for a project, in production you would restrict it to your site.
- `app.use(express.json())` - without this, `req.body` would be `undefined`. It parses JSON bodies into a JavaScript object. It must come **before** the routes.
- `app.use('/api/auth', authRoutes)` - "anything starting with `/api/auth` goes to `authRoutes`". Inside that file the routes are written *relative* to the prefix: `router.post('/login')` becomes `POST /api/auth/login`.
- `app.use('/api', skillRoutes)` - skills use the bare `/api` prefix because their paths are `/skills`, `/my-skills`, `/matches` -> `/api/skills`, `/api/my-skills`, `/api/matches`.
- **Why `/api`?** Keeps API URLs distinct from page URLs.
- **Order matters:** Express runs `use` calls top to bottom, so `cors` and `express.json` are before the routes.

---

# PART 6 - Authentication (Step 2, part 2)

This is the hardest and most important part. Everything else depends on "who is making this request?".

## 6.1 The ideas first

> **Authentication** = proving who you are (login). **Authorization** = what you are allowed to do (admin only, only the receiver can answer).

**Why not store the password?** If the database leaks, every user's password leaks. So we store only a *hash*.

> **Concept - hashing vs encryption.** Encryption can be reversed with a key. A hash is one-way: you can check "does this password produce this hash?" but never recover the password. **bcrypt** adds a random *salt* (so two users with the same password get different hashes) and is deliberately *slow* (the `10` is the cost factor) so guessing millions of passwords takes forever.

**How does the server remember a logged-in user?** HTTP forgets everyone after each request. We use a **JWT (JSON Web Token)**:

> **Concept - JWT.** A text string with 3 parts: `header.payload.signature`. Our payload is `{ id, role, iat, exp }`. The server *signs* it using `JWT_SECRET`. Anyone can read the payload, but if they change even one character (say `role` to `admin`), the signature no longer matches and verification fails. The client stores the token and sends it with each request. The server keeps **no session data** - it only verifies the signature. That is called *stateless*.

Flow: login → server creates token → browser stores it → browser sends `Authorization: Bearer <token>` on every protected call → `verifyToken` checks it.

## 6.2 `server/src/routes/authRoutes.js`
```js
const router = express.Router();

router.post('/register', controller.register);
router.post('/login', controller.login);
router.get('/me', verifyToken, controller.me);
```
Register and login are public (you are not logged in yet). `/me` needs a valid token. `express.Router()` is a mini-app for one group of URLs.

## 6.3 `server/src/controllers/authController.js`

### makeToken
```js
function makeToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
}
```
- Payload contains only `id` and `role`. **Not** the email or password, because the payload is readable by anyone.
- `expiresIn: '1h'` - the token stops working after one hour. If it is stolen, the damage window is limited.
- Role in the token means `isAdmin` can check it without a database query. Trade-off: if an admin were demoted, their old token would still say `admin` for up to an hour.

### register
```js
async function register(req, res) {
  try {
    const name = req.body.name;
    const email = req.body.email;
    const password = req.body.password;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // check if email is already used
    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Email is already registered' });
    }

    // never save the plain password, save the hash
    const hash = await bcrypt.hash(password, 10);

    // role is not taken from the request, new users are always students
    const [result] = await db.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [name, email, hash, 'student']
    );

    const user = { id: result.insertId, name: name, email: email, role: 'student' };
    res.status(201).json({ token: makeToken(user), user: user });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Something went wrong' });
  }
}
```
Walk through:
1. `async function` + `await` - database and hashing take time; `await` waits for the result without freezing the server.
2. `req.body` - the JSON the client sent (thanks to `express.json()`).
3. **Validation** - missing field → `400 Bad Request`. `return` stops the function; without it, the code would continue and try to send two responses.
4. **Duplicate email check** - gives a friendly message. (The `UNIQUE` constraint on `email` remains the final safety net.)
5. `bcrypt.hash(password, 10)` - produces the hash that gets stored.
6. **The INSERT hard-codes `'student'`.** The server never reads `role` from `req.body`. If it did, anyone could send `{"role":"admin"}` and make themselves admin. *This single line is a key security rule.*
7. `result.insertId` - the id MySQL gave the new row, used for the token.
8. `res.status(201)` - 201 means "Created". We return `{ token, user }` so the user is logged in immediately after registering. The user object has **no password_hash**.
9. `catch` - any unexpected error (e.g. database down) → log it for developers, send a generic `500` message to the user (no internal details leaked).

### login
```js
async function login(req, res) {
  try {
    const email = req.body.email;
    const password = req.body.password;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Wrong email or password' });
    }

    const found = rows[0];
    const same = await bcrypt.compare(password, found.password_hash);
    if (!same) {
      return res.status(401).json({ message: 'Wrong email or password' });
    }

    // do not send the password hash back
    const user = { id: found.id, name: found.name, email: found.email, role: found.role };
    res.json({ token: makeToken(user), user: user });
  } ...
}
```
- Find the user by email. `rows` is an array; `rows[0]` is the user.
- `bcrypt.compare(plain, hash)` - hashes the typed password using the salt stored inside the hash and compares.
- **Both failures return the same message** ("Wrong email or password"). If they differed, an attacker could discover which emails are registered.
- `401 Unauthorized` = "I don't know who you are".
- The response copies only safe fields into `user`, so `password_hash` is not sent to the browser.

### me
```js
const [rows] = await db.query('SELECT id, name, email, role FROM users WHERE id = ?', [req.user.id]);
if (rows.length === 0) { return res.status(404).json({ message: 'User not found' }); }
res.json(rows[0]);
```
Returns the logged-in user from the database. `req.user` comes from `verifyToken`. (The React app does not currently call it - it is useful for checking a token.)

## 6.4 `server/src/middleware/verifyToken.js`
```js
function verifyToken(req, res, next) {
  const header = req.headers.authorization;
  if (!header) {
    return res.status(401).json({ message: 'Please login first' });
  }

  const token = header.split(' ')[1];
  try {
    const data = jwt.verify(token, process.env.JWT_SECRET);
    // save the user id and role so controllers can use them
    req.user = { id: data.id, role: data.role };
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid token, please login again' });
  }
}
```
> **Concept - middleware.** A function `(req, res, next)` that runs between the request and the controller. It either ends the request itself (`res.status(401)...`) or calls `next()` to pass control onward.

1. Read the `Authorization` header. No header → `401 Please login first`.
2. The header looks like `Bearer eyJhbGci...`. `split(' ')[1]` takes the part after the space.
3. `jwt.verify` checks the signature **and** the expiry. If the token was edited, forged, or expired it **throws**, the `catch` runs, and the user gets `401`.
4. On success we attach `req.user = { id, role }`. **Controllers always use `req.user.id`, never an id sent by the client.** That is what stops a user acting as someone else.
5. `next()` hands over to the next function (the controller).

## 6.5 `server/src/middleware/isAdmin.js`
```js
function isAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only admin can do this' });
  }
  next();
}
```
Runs *after* `verifyToken` (it needs `req.user`). Order is written in the route: `router.get('/users', verifyToken, isAdmin, controller.getUsers)`.

> **401 vs 403.** 401 = not logged in / invalid credentials. 403 = logged in, but not allowed.

---

# PART 7 - The client skeleton (Step 3, part 1)

> **Concept - SPA (Single Page Application).** The server sends *one* HTML file. React then draws different "pages" by swapping components. React Router changes the URL and the visible component *without reloading the browser*.

## 7.1 `client/index.html`
```html
<div id="root"></div>
<script type="module" src="/src/main.jsx"></script>
```
An almost empty page. React will fill `#root`. `type="module"` lets the browser load our `import` statements (Vite handles the rest).

## 7.2 `client/vite.config.js`
```js
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
});
```
`react()` plugin = understand JSX. `strictPort: true` = if 5173 is busy, **fail** instead of silently choosing another port, because everything else assumes 5173.

## 7.3 `client/src/main.jsx`
```jsx
ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
);
```
- Finds `#root`, tells React to render there.
- `<BrowserRouter>` wraps the whole app so every component can use routing (`Link`, `useNavigate`, `Routes`).
- Imports `./index.css` once - styles are global.

## 7.4 `client/src/App.jsx` - layout and routes
```jsx
function App() {
  return (
    <div className="layout">
      <Navbar />
      <main className="container main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/my-skills" element={<MySkills />} />
          <Route path="/matches" element={<Matches />} />
          <Route path="/requests" element={<Requests />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
```
- Navbar and Footer sit **outside** `<Routes>`, so they appear on every page. Only the middle changes.
- Each `<Route path element>` says "at this URL show this component".
- `path="*"` matches any URL not matched above → the 404 page. It must be last.

## 7.5 `client/src/services/api.js`
```js
const api = axios.create({
  baseURL: 'http://localhost:5000/api',
});
export default api;
```
One shared axios instance. Pages write `api.get('/matches')` rather than the full URL. (Hard-coded for the project; for deployment it would come from an environment variable.)

> **Concept - axios.** Sends HTTP requests. It converts JS objects to JSON automatically and returns `response.data`. If the server replies 4xx/5xx, axios **throws** an error; `err.response.data` holds the server's JSON (our `{ message }`). If the server cannot be reached at all, `err.response` does not exist - that is how pages tell "server said no" from "server is down".

## 7.6 `client/src/components/Navbar.jsx`
```jsx
function Navbar() {
  const navigate = useNavigate();

  // the logged in user is saved in localStorage when we login
  const userText = localStorage.getItem('user');
  let user = null;
  if (userText) {
    user = JSON.parse(userText);
  }

  // logout = just remove the token and user from localStorage
  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  }
  ...
```
> **Concept - localStorage.** Key/value storage in the browser that survives refresh and closing the tab. Values must be strings, so the `user` object is saved with `JSON.stringify` and read back with `JSON.parse`.

- The Navbar *decides what to show* from `user`:
```jsx
{user && <NavLink to="/my-skills">My Skills</NavLink>}
{user && <NavLink to="/matches">Matches</NavLink>}
{user && <NavLink to="/requests">Requests</NavLink>}
{user && user.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
{user ? ( <> name + Logout button </> ) : ( <> Login + Register links </> )}
```
`a && b` shows `b` only if `a` is truthy. `cond ? A : B` picks one of two things. `<>...</>` is a fragment (groups elements without extra HTML).
- `NavLink` automatically adds the class `active` to the link of the current page; the CSS uses it to highlight. `end` on the Home link stops it being "active" on every URL (since `/` is the start of all paths).
- **Logout** = delete the two keys and go to `/login`. No server call is needed: JWTs are stateless, the token just stops being sent.
- **Important:** hiding the Admin link is only convenience. A student could type `/admin` - and the server would still answer `403`.

## 7.7 `client/src/components/Footer.jsx`
Static text in a `<footer>`. Nothing dynamic.

## 7.8 `client/src/index.css` - one stylesheet
```css
:root {
  --color-bg: #ffffff;  --color-text: #1f2933;  --color-muted: #667085;
  --color-accent: #1d4ed8;  --color-accent-dark: #1e3a8a;
  --color-border: #d0d5dd;  --color-danger: #b42318;  --color-success: #067647;
  --space-1: 4px; --space-2: 8px; --space-3: 16px; --space-4: 24px; --space-5: 40px;
  --radius: 4px;
}
```
**CSS variables** hold the theme. To change the blue accent, edit one line. Sections:
- **Layout:** `.layout { min-height: 100vh; display: flex; flex-direction: column; }` and `.main { flex: 1; }` push the footer to the bottom even on short pages. `.container` centres content at max 1000px.
- **Navbar:** flex row, space between brand and links, `flex-wrap: wrap` so it still works on narrow screens; `.nav-links a.active` is the highlight.
- **Forms:** inputs/selects/textareas are 100% width with borders, `:focus` outline in accent colour. `.form-page { max-width: 420px; }` keeps forms narrow.
- **Buttons:** `button, .btn` share a style so a `<Link className="btn">` looks like a button. `.btn-danger` (red) for delete/reject; `.link-button` makes the Logout button look like a nav link.
- **Tables:** full width, collapsed borders, light header background.
- **Messages:** `.error` (red), `.success` (green), `.muted` (grey).

---

# PART 8 - Login and Register pages (Step 3, part 2)

Both pages are the same pattern. Learn it once - the rest of the client reuses it.

## 8.1 The React ideas

> **Component** - a function that returns JSX (HTML-like syntax).
>
> **State** - `const [email, setEmail] = useState('')`: `email` is the current value, `setEmail` changes it **and re-renders** the component.
>
> **Controlled input** - `<input value={email} onChange={(e) => setEmail(e.target.value)} />`: the field shows state, and every keystroke updates state. React state is the single source of truth.

## 8.2 `Login.jsx`
```jsx
function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    try {
      const response = await api.post('/auth/login', { email: email, password: password });
      // save token and user so we stay logged in
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      navigate('/my-skills');
    } catch (err) {
      if (err.response) {
        setError(err.response.data.message);
      } else {
        setError('Cannot reach the server');
      }
    }
  }
  ...form JSX...
```
Step by step:
1. Three pieces of state: two form fields and an error message.
2. `<form onSubmit={handleSubmit}>` - pressing Enter or the button calls it.
3. `e.preventDefault()` - stops the browser's default behaviour of reloading the page on form submit (which would destroy our SPA state).
4. `setError('')` - clear any old error.
5. `api.post('/auth/login', {...})` → `POST http://localhost:5000/api/auth/login` with JSON.
6. **Success:** the server returned `{ token, user }`. Save both in `localStorage`, then `navigate('/my-skills')` (a redirect from code).
7. **Failure:** axios throws. If `err.response` exists the server answered (e.g. 401) and `err.response.data.message` is the text we wrote in the controller ("Wrong email or password"). If not, the network/server is down.
8. The JSX shows `{error && <p className="error">{error}</p>}` - the paragraph only exists when `error` is non-empty.

## 8.3 `Register.jsx`
Same structure plus **client-side checks** before calling the server:
```jsx
if (name === '' || email === '' || password === '') { setError('Please fill all the fields'); return; }
if (password.length < 6) { setError('Password must be at least 6 characters'); return; }
```
**Why validate in two places?** The browser check is for *speed and friendliness* (no network trip). The server check is the *real* rule, because anyone can bypass the browser (using curl or Postman). On success it saves token and user (the register endpoint returns them) so the new student is logged in at once and sent to `/my-skills`.

---

# PART 9 - Skills (Step 4)

## 9.1 Server: `skillRoutes.js`
```js
router.get('/skills', verifyToken, controller.getSkills);
router.get('/my-skills', verifyToken, controller.getMySkills);
router.post('/my-skills', verifyToken, controller.addMySkill);
router.delete('/my-skills/:id', verifyToken, controller.deleteMySkill);
router.get('/matches', verifyToken, controller.getMatches);
```
All need login. `:id` is a **route parameter**: for `DELETE /api/my-skills/12`, `req.params.id` is `'12'`.

## 9.2 Server: `skillController.js`

### getSkills
```js
const [rows] = await db.query('SELECT id, name FROM skills ORDER BY name');
res.json(rows);
```
All skills, alphabetical. Used for the dropdown.

### getMySkills
```js
const [rows] = await db.query(
  `SELECT user_skills.id, user_skills.type, skills.name AS skill_name
   FROM user_skills
   JOIN skills ON skills.id = user_skills.skill_id
   WHERE user_skills.user_id = ?`,
  [req.user.id]
);
```
> **Concept - JOIN.** `user_skills` only stores a `skill_id` number. To show "Java" we join the `skills` table on the matching id and pull `skills.name`. `AS skill_name` renames the column in the result.

`WHERE user_skills.user_id = ?` with `req.user.id` (from the token) → only **my** rows. Result per row: `{ id, type, skill_name }`. That `id` is the `user_skills` row id, needed for deleting.

### addMySkill
```js
const skillId = req.body.skill_id;
const type = req.body.type;

if (!skillId || (type !== 'teach' && type !== 'learn')) {
  return res.status(400).json({ message: 'Choose a skill and teach or learn' });
}

const [existing] = await db.query(
  'SELECT id FROM user_skills WHERE user_id = ? AND skill_id = ? AND type = ?',
  [req.user.id, skillId, type]
);
if (existing.length > 0) {
  return res.status(400).json({ message: 'You already added this skill' });
}

await db.query('INSERT INTO user_skills (user_id, skill_id, type) VALUES (?, ?, ?)', [req.user.id, skillId, type]);
res.status(201).json({ message: 'Skill added' });
```
- `type` must be **exactly** `teach` or `learn` (matches the ENUM).
- The duplicate check exists to give a friendly message (the table's UNIQUE would otherwise throw a raw database error → 500).
- `user_id` comes from the token, so you can only add to **your own** list.

### deleteMySkill
```js
await db.query('DELETE FROM user_skills WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
```
The extra `AND user_id = ?` is essential. Without it, any logged-in user could delete anyone's skill by guessing ids (an **IDOR** - Insecure Direct Object Reference - bug). With it, a foreign id simply matches nothing.

## 9.3 Client: `MySkills.jsx`

State:
```jsx
const [allSkills, setAllSkills] = useState([]);   // for the dropdown
const [mySkills, setMySkills] = useState([]);     // my table
const [skillId, setSkillId] = useState('');       // chosen skill
const [type, setType] = useState('teach');        // teach or learn
const [error, setError] = useState('');
```

Loading data when the page opens:
```jsx
useEffect(() => {
  if (!localStorage.getItem('token')) { navigate('/login'); return; }
  async function loadAllSkills() { ... api.get('/skills', {headers: {Authorization: 'Bearer ' + token}}) ... }
  loadAllSkills();
  loadMySkills();
}, []);
```
> **Concept - useEffect.** Runs code *after* the component appears. With `[]` as the second argument it runs **once** - perfect for "fetch data when the page opens". (Doing the fetch directly in the function body would re-run on every render, creating an endless loop.) Effect callbacks cannot be `async` themselves, so we define an `async function` inside and call it.

- The first lines are the **route guard**: no token → go to login. It is a UX nicety; the real protection is that the API rejects tokenless calls.
- `loadMySkills` is defined *outside* the effect because it is reused after add and delete.

Adding:
```jsx
await api.post('/my-skills', { skill_id: skillId, type: type }, { headers: { Authorization: 'Bearer ' + token } });
loadMySkills();
```
Axios argument order: `post(url, body, config)`. After success we call `loadMySkills()` again - **re-fetch from the server** instead of editing local state. Simpler and always matches the database.

Rendering:
```jsx
<select value={skillId} onChange={(e) => setSkillId(e.target.value)}>
  <option value="">-- choose a skill --</option>
  {allSkills.map((skill) => (<option key={skill.id} value={skill.id}>{skill.name}</option>))}
</select>
```
> **Concept - `map` and `key`.** `array.map(fn)` turns each data item into JSX. `key` must be unique per item so React can track rows efficiently.

The table uses a conditional: `mySkills.length === 0 ? <p>You have not added any skills yet.</p> : <table>...</table>`. The Remove button calls `handleDelete(item.id)` through `onClick={() => handleDelete(item.id)}` (the arrow function passes the id; writing `onClick={handleDelete(item.id)}` would call it immediately during render).

---

# PART 10 - Matches (Step 5) - the heart of the product

## 10.1 The SQL, explained slowly
```sql
SELECT users.id AS user_id, users.name AS user_name,
       skills.id AS skill_id, skills.name AS skill_name
FROM user_skills AS mine
JOIN user_skills AS theirs ON theirs.skill_id = mine.skill_id AND theirs.type = 'teach'
JOIN users  ON users.id  = theirs.user_id
JOIN skills ON skills.id = mine.skill_id
WHERE mine.user_id = ? AND mine.type = 'learn' AND theirs.user_id != ?
```
> **Concept - self-join.** Using the *same table twice* under different names (aliases). Here `user_skills` plays two roles: `mine` and `theirs`.

Think of it as three questions:
1. **`mine`** - which rows of `user_skills` are mine **and** `type = 'learn'`? ("skills I want")
2. **`theirs`** - for each of those, find *other* rows with the **same `skill_id`** and `type = 'teach'`. ("someone who teaches it")
3. Attach the teacher's name (`JOIN users`) and the skill name (`JOIN skills`).
4. `theirs.user_id != ?` - exclude myself (if I list a skill as both teach and learn, I should not match with myself).

Both `?` receive `req.user.id`. Result: one row per (teacher, skill) pair - `{ user_id, user_name, skill_id, skill_name }`.

**Walk-through with seed data.** Aarav (id 2) learns MySQL (6). Who teaches MySQL? Diya (id 3). Result: `Diya Patil - MySQL`. For Sneha (5): learns Node.js (nobody teaches) and React (Rohan teaches) → `Rohan Mehta - React`.

Note that matching is **one-directional**: "they teach what I want", not "we both want what the other teaches". That keeps the logic simple and the product useful.

## 10.2 `Matches.jsx`
- Loads matches on open (same guard + effect pattern).
- Each row's button: `onClick={() => handleRequest(match)}`.
```jsx
await api.post('/requests',
  { to_user_id: match.user_id, skill_id: match.skill_id },
  { headers: { Authorization: 'Bearer ' + token } });
setMessage('Request sent to ' + match.user_name);
```
- `message` (green) and `error` (red) states show the outcome. For errors it prefers the server's message (e.g. "You already sent this request") over a generic one:
```jsx
if (err.response && err.response.data.message) { setError(err.response.data.message); } else { setError('Could not send the request'); }
```
- The row `key` is `match.user_id + '-' + match.skill_id` because one teacher can appear several times (once for each wanted skill they teach), so `user_id` alone is not unique.
- Empty list → helpful hint pointing to My Skills.

---

# PART 11 - Requests (Step 6)

## 11.1 Server: `requestRoutes.js`
```js
router.post('/', verifyToken, controller.sendRequest);
router.get('/', verifyToken, controller.getRequests);
router.put('/:id', verifyToken, controller.updateRequest);
```
Mounted at `/api/requests`, so these are `POST /api/requests`, `GET /api/requests`, `PUT /api/requests/:id`.

## 11.2 `sendRequest`
```js
const toUserId = req.body.to_user_id;
const skillId = req.body.skill_id;

if (!toUserId || !skillId) { return res.status(400)... }
if (toUserId == req.user.id) { return res.status(400).json({ message: 'You cannot send a request to yourself' }); }

const [old] = await db.query('SELECT id FROM requests WHERE from_user_id = ? AND to_user_id = ? AND skill_id = ?', [req.user.id, toUserId, skillId]);
if (old.length > 0) { return res.status(400).json({ message: 'You already sent this request' }); }

await db.query('INSERT INTO requests (from_user_id, to_user_id, skill_id) VALUES (?, ?, ?)', [req.user.id, toUserId, skillId]);
res.status(201).json({ message: 'Request sent' });
```
- Sender is always `req.user.id` - you cannot send a request "as" someone else.
- `toUserId == req.user.id` uses loose `==` on purpose: the body might contain `3` or `"3"`, the token id is a number.
- The duplicate check ignores `status`, so even a rejected request cannot be re-sent (a known limitation).
- The INSERT omits `status` → default `'pending'`.

## 11.3 `getRequests`
Two queries, one for each direction.
```sql
-- sent: I am from_user_id, show the OTHER person (to_user_id)
SELECT requests.id, requests.status, users.name AS other_name, skills.name AS skill_name,
       IF(requests.status = 'accepted', users.email, NULL) AS other_email
FROM requests
JOIN users  ON users.id  = requests.to_user_id
JOIN skills ON skills.id = requests.skill_id
WHERE requests.from_user_id = ?
```
The *received* query is identical but joins on `from_user_id` and filters `to_user_id = ?`. Using the neutral names `other_name` / `other_email` lets the **same React table code** work for both lists.

**The privacy trick:** `IF(requests.status = 'accepted', users.email, NULL)`. The database returns the other person's email only when accepted; otherwise `NULL`. Even if someone inspects the network response in dev tools, a pending or rejected request reveals no email. The privacy rule lives on the server.

Response: `{ sent: [...], received: [...] }`.

## 11.4 `updateRequest`
```js
const status = req.body.status;
if (status !== 'accepted' && status !== 'rejected') { return res.status(400)... }

// only the person who received the request can change it
const [result] = await db.query('UPDATE requests SET status = ? WHERE id = ? AND to_user_id = ?', [status, req.params.id, req.user.id]);
if (result.affectedRows === 0) { return res.status(403).json({ message: 'You cannot change this request' }); }
res.json({ message: 'Request ' + status });
```
One query does **two jobs**: it finds the request *and* checks the permission. `AND to_user_id = <me>` means only the receiver matches. If zero rows were updated, either the id does not exist or it is not yours → `403`. You can't accept a request sent *to someone else*, and you can't accept your own sent request.

## 11.5 `Requests.jsx`
- State: `sent`, `received`, `error`, and `shownId` (which row's email is currently revealed).
- `loadRequests` sets both lists from `response.data.sent` / `.received`.
- `handleAnswer(id, status)` → `PUT /requests/<id>` with `{ status }`, then reloads.
- **Received table:** pending rows show Accept / Reject; accepted rows show "See contact details".
```jsx
{item.status === 'accepted' && (
  shownId === item.id ? <span>{item.other_email}</span> : <button onClick={() => setShownId(item.id)}>See contact details</button>
)}
```
Clicking the button sets `shownId`, React re-renders, and that row now shows the email. The email was already in the data (only for accepted rows) - the button is a small UX touch, not security.
- **Sent table:** read-only status plus the same contact-details button for accepted rows.

---

# PART 12 - Admin (Step 7)

## 12.1 Server
`adminRoutes.js`:
```js
// every admin route needs login and admin role
router.get('/users', verifyToken, isAdmin, controller.getUsers);
router.delete('/users/:id', verifyToken, isAdmin, controller.deleteUser);
```
Middleware run **left to right**: logged in? → admin? → then the controller.

`adminController.js`:
```js
// getUsers
const [rows] = await db.query('SELECT id, name, email, role FROM users');   // never the hash

// deleteUser
if (req.params.id == req.user.id) { return res.status(400).json({ message: 'You cannot delete yourself' }); }
await db.query('DELETE FROM users WHERE id = ?', [req.params.id]);
```
- Self-delete is blocked, otherwise the last admin could lock everyone out.
- One `DELETE` is enough because of `ON DELETE CASCADE`: the user's `user_skills` and `requests` disappear with them.
- `==` again because `req.params.id` is a string and `req.user.id` is a number.

## 12.2 `Admin.jsx`
- Same guard + load pattern calling `/admin/users`.
- A student who types `/admin` sees "Could not load users (only admin can see this page)" because the server returned 403 and the `catch` ran.
- Delete button only for `user.role === 'student'` rows (extra UI protection; the server also blocks self-delete).
- After deleting, `loadUsers()` refreshes the list.

---

# PART 13 - About, Contact, Home, NotFound (Step 8)

## 13.1 Contact (server + client)
`contactRoutes.js`: `router.post('/', controller.saveMessage)` - **no `verifyToken`**, because visitors without an account should be able to write to us.

`contactController.saveMessage`: checks `name`, `email`, `message` are present, then `INSERT INTO contact_messages`, replying `201 Thanks, your message was sent`.

`Contact.jsx`: three controlled fields (`name`, `email`, `message`), plus `error` and `success` states. On success it shows the server's message and **clears the form** by setting each field back to `''`. Notice it calls `api.post` with **no Authorization header** - the endpoint is public.

## 13.2 Home
Reads the token: `token ? <Link to="/matches" className="btn">See my matches</Link> : <Link to="/register" className="btn">Get started</Link>`. A logged-in visitor gets a shortcut to their matches; a new visitor is invited to register.

## 13.3 About
Static text: the idea and a 4-step "How it works" list.

## 13.4 NotFound
Shown for any unknown URL (`path="*"`). Contains a `Link` back to home.

---

# PART 14 - The whole system in motion

## 14.1 Full demo flow with exactly what happens
1. **Register** (`Register.jsx`): validate → `POST /api/auth/register` → hash password → insert student → `{token,user}` → saved in localStorage → redirect to My Skills.
2. **Add skills** (`MySkills.jsx`): `POST /api/my-skills` (JWT header) → `verifyToken` → insert with token's user id → page re-fetches.
3. **Login as Aarav** → **Matches** → `GET /api/matches` → self-join → "Diya - MySQL" → **Send request** → `POST /api/requests` → row `pending`.
4. **Login as Diya** → **Requests** → received table shows Aarav's pending request → **Accept** → `PUT /api/requests/:id {status:'accepted'}` → `UPDATE ... AND to_user_id = Diya`.
5. Both users now see `accepted` and can reveal each other's email (the SQL `IF` now returns it).
6. **Login as admin** → `/admin` → `GET /api/admin/users` (verifyToken → isAdmin) → Delete a student → cascade removes their data.
7. **Logout** → remove token/user → `/my-skills` now redirects to login; API calls without a token get 401.

## 14.2 Security map - which rule protects what

| Threat | Protection | Where |
|---|---|---|
| Password theft from DB | Only bcrypt hashes stored | `authController` |
| SQL injection | `?` placeholders on all queries | all controllers |
| Becoming admin by registering | Role hard-coded to student, never read from body | `register` |
| Forging a token | Signature with `JWT_SECRET`; expiry 1h | `verifyToken`, `makeToken` |
| Calling APIs without logging in | `verifyToken` returns 401 | all protected routes |
| Student using admin API | `isAdmin` returns 403 | `adminRoutes` |
| Deleting someone else's skill | `AND user_id = ?` | `deleteMySkill` |
| Answering someone else's request | `AND to_user_id = ?` + 403 | `updateRequest` |
| Sending a request as someone else | sender = `req.user.id` | `sendRequest` |
| Leaking contact emails | SQL returns email only when accepted | `getRequests` |
| Learning which emails exist | Same message for wrong email / wrong password | `login` |
| Leaking error details | Generic 500 message, details only in server log | every `catch` |
| Admin locking themselves out | Cannot delete own account | `deleteUser` |

**Golden rule to remember:** the React code is for convenience; the server code is for security.

## 14.3 Data shapes between client and server (cheat sheet)
- Login/Register response: `{ token: "eyJ...", user: { id, name, email, role } }`
- `GET /my-skills`: `[ { id, type, skill_name } ]`
- `GET /matches`: `[ { user_id, user_name, skill_id, skill_name } ]`
- `GET /requests`: `{ sent: [ { id, status, other_name, skill_name, other_email } ], received: [ ... ] }`
- Errors (any): `{ message: "..." }` - and every page shows `err.response.data.message`.

---

# PART 15 - Limitations and viva Q&A

## 15.1 Honest limitations (say these before they ask)
- **No automated tests** - only manual and curl testing.
- **Expired token is not handled nicely** - after 1 hour calls fail with 401 and the page shows an error instead of redirecting to login.
- **Token in localStorage** can be read by JavaScript; an XSS flaw could steal it. Safer: httpOnly cookies.
- **`cors()` is fully open** and the API base URL is hard-coded in `api.js`.
- **Repeated code** - every page builds the `Authorization` header itself. An axios *interceptor* would do it once.
- **Requests are not fully validated** - the server doesn't check that `to_user_id`/`skill_id` exist or that the person really teaches that skill (a bad id would raise a foreign-key error → 500).
- **A rejected request cannot be re-sent**, and there is no cancel.
- **`deleteMySkill`** says "Skill removed" even if nothing matched.
- **Admin can't read contact messages** in the UI (they're only in the database).
- No pagination, no rate limiting on login, no password reset.

## 15.2 Questions you may be asked

**Why React?** Components and state: change the data and the UI updates. Routing without reloads.

**What is the difference between `useState` and `useEffect`?** `useState` stores data that re-renders the component when changed. `useEffect` runs side-effect code (like fetching) after render.

**Why `[]` in `useEffect`?** Run once, when the page opens.

**What is JWT? Can a user make themselves admin by editing it?** A signed token with id and role. No - editing the payload invalidates the signature, and only the server knows `JWT_SECRET`.

**Why bcrypt instead of SHA-256 or encryption?** One-way, salted, deliberately slow.

**How do you prevent SQL injection?** Placeholders - values never get concatenated into SQL.

**401 vs 403?** Not authenticated vs authenticated but not allowed.

**What is middleware?** A function that runs before the controller and can stop or pass on the request. We use `verifyToken` and `isAdmin`.

**What is CORS?** A browser rule blocking cross-origin reads; the server opts in with headers, `cors()` adds them.

**Why a connection pool?** Reuse open connections for speed.

**What does `ON DELETE CASCADE` do?** Deleting a parent row automatically deletes child rows that reference it.

**How do matches work?** Self-join of `user_skills`: rows where I `learn` a skill and someone else `teach`es the same skill.

**How is "only the receiver can accept" enforced?** `WHERE id = ? AND to_user_id = <my id from the token>`; zero changed rows → 403.

**Why validate on both client and server?** Client = speed and friendliness; server = the real enforcement.

**How can a user register as admin?** They can't; the role is set to `student` in code. Admin comes from `seed.sql`.

**Why are `server.js` and `app.js` separate?** `app.js` builds the app (testable), `server.js` starts it.

**Why raw SQL, not an ORM?** Queries are short, and writing SQL shows understanding of joins and placeholders.

**How would you improve it?** Tests, axios interceptor, token-expiry handling, httpOnly cookies, stricter validation, cancel/re-send requests, deployment config.

---

# PART 16 - Glossary

- **API** - the set of URLs the server exposes for the client to call.
- **Bearer token** - a token sent as `Authorization: Bearer <token>`.
- **bcrypt** - password hashing algorithm (salted, slow).
- **Controller** - function holding the logic for a route.
- **CORS** - browser rule for cross-origin requests.
- **CSS variable** - `--name: value` reused with `var(--name)`.
- **Foreign key** - column that must match an id in another table.
- **Hash** - one-way fingerprint of data.
- **IDOR** - using someone else's id to access their data when there's no ownership check.
- **JSON** - text format for data objects.
- **JWT** - signed token proving identity.
- **Junction table** - table that links two others (many-to-many).
- **Middleware** - function between request and controller.
- **Pool** - a set of reusable DB connections.
- **Props / JSX** - JSX is HTML-like syntax in JavaScript; props are inputs to components (this project passes data mainly through state).
- **Salt** - random data added before hashing.
- **SPA** - single-page application.
- **State** - data in a component that triggers re-render when changed.
- **Status code** - number summarising the response (200, 201, 400, 401, 403, 404, 500).
- **Stateless** - server stores no per-user session; each request carries its proof.
- **XSS** - injecting malicious script into a page; why storing tokens in localStorage has a trade-off.

---

*End of guide. If you can explain Part 2.4 (the journey of one request), Part 6 (authentication), Part 10 (the matching SQL) and Part 14.2 (the security map), you can explain the whole project.*
