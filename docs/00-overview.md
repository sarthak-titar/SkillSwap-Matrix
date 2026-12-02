# 00 - Overview

## The problem we solve
Every CDAC student is strong in some modules and weak in others. SkillSwap lets a student list the skills they can **teach** and the skills they want to **learn**. The site then **matches** them with students who teach what they want to learn. They send a **request**, and the other student **accepts or rejects** it. After acceptance, the two can see each other's email.

## Roles
- **student** - can manage own skills, see matches, send/answer requests.
- **admin** - can also see all users and delete a student. Admin is created in `seed.sql`; nobody can register as admin (the server ignores any role sent in the request).

## The three parts (three-tier architecture)

```
 Browser (React app, port 5173)
        |  axios sends HTTP + JSON  (Authorization: Bearer <token>)
        v
 Express server (port 5000)
   app.js -> routes -> middleware (verifyToken / isAdmin) -> controller
        |  mysql2 pool, SQL with ? placeholders
        v
 MySQL database "skillswap" (5 tables)
```

**Why split like this?**
- The browser can never be trusted (anyone can edit JavaScript in dev tools), so rules (who can delete what) live on the **server**.
- Only the server talks to the database, so the DB password never reaches the browser.
- Each part can be changed separately: we could replace React without touching the database.

## Journey of one request (memorise this)
Example: a student opens the Matches page.
1. React `Matches.jsx` calls `api.get('/matches', {headers: {Authorization: 'Bearer ' + token}})`.
2. Browser sends `GET http://localhost:5000/api/matches`.
3. `app.js`: `cors()` allows it, `express.json()` parses any body, `/api` is handled by `skillRoutes`.
4. `skillRoutes.js`: route `/matches` runs `verifyToken` first.
5. `verifyToken.js` reads the header, verifies the JWT, puts `req.user = {id, role}`, calls `next()`.
6. `skillController.getMatches` runs a SQL query using `req.user.id`, returns JSON.
7. React stores the JSON in state (`setMatches`) and re-renders the table.

## Tech stack and why

| Tool | What it is | Why we chose it |
|------|-----------|-----------------|
| **React 18** | UI library, builds the page from components | Taught in the course; page updates automatically when state changes |
| **Vite** | Dev server + bundler for the client | Very fast start, simple config (`vite.config.js` is 7 lines) |
| **React Router v6** | Client-side routing | Lets one HTML page behave like many pages without full reloads |
| **Axios** | HTTP client | Cleaner than `fetch` (auto JSON, error object has `err.response`) |
| **Plain CSS** (`index.css`) | Styling | Keeps things simple; no framework to learn. Colours/spacing are CSS variables in `:root` |
| **Node.js** | Runs JavaScript on the server | Same language as the client |
| **Express 5** | Web framework for Node | Minimal: routing + middleware |
| **mysql2** (promise) | MySQL driver | `async/await` support, parameterised queries, connection pool |
| **MySQL 8** | Relational database | Our data is naturally relational (users, skills, requests linked by ids) |
| **bcrypt** | Password hashing | Slow on purpose + automatic salt, so stolen hashes are hard to crack |
| **jsonwebtoken** | Creates/verifies JWTs | Stateless login: server needs no session storage |
| **cors** | Express middleware | Browser blocks calls from port 5173 to 5000 unless the server allows it |
| **dotenv** | Loads `.env` into `process.env` | Keeps secrets (DB password, JWT secret) out of the code |
| **nodemon** | Restarts server on file save | Dev convenience only |

**Why raw SQL and not an ORM (Sequelize/Prisma)?** Our queries are short, and writing SQL ourselves shows we understand joins and placeholders. An ORM hides that and adds a lot to learn.

**Why no TypeScript, no Redux, no custom hooks?** The project is deliberately beginner-level (see `CLAUDE.md`): `useState` + `useEffect` + axios in each page. Repeating a little code between pages is accepted in exchange for simplicity.

## Folder map
```
cdac-skillswap/
  client/            React app
    src/main.jsx       entry: mounts <App/> inside <BrowserRouter>
    src/App.jsx        layout + all routes
    src/services/api.js  shared axios instance
    src/components/    Navbar.jsx, Footer.jsx
    src/pages/         Home, About, Contact, Login, Register,
                       MySkills, Matches, Requests, Admin, NotFound
    src/index.css      all styles
  server/            Express API
    server.js          loads .env, starts listening
    src/app.js         builds the Express app, mounts routes
    src/config/db.js   MySQL connection pool
    src/routes/        URL -> controller (+ middleware)
    src/controllers/   the real logic + SQL
    src/middleware/    verifyToken.js, isAdmin.js
  database/          schema.sql (tables), seed.sql (sample data)
  docs/              this handbook
```

## Why `server.js` and `app.js` are separate
`app.js` only **builds** the app (middleware + routes). `server.js` loads `.env` and **starts listening**. Keeping them apart means the app could be imported in tests without opening a port. (We have no tests, but the split is a normal convention.)
