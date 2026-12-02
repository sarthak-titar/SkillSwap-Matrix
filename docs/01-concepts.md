# 01 - Concepts you must know

Short, plain explanations. Each ends with **where we use it**.

## HTTP and REST
- A browser talks to a server with **requests**; the server answers with a **response** (status code + body).
- **Verbs** say the intention: `GET` read, `POST` create, `PUT` update, `DELETE` remove.
- **Status codes**: `200` OK, `201` created, `400` bad input from the client, `401` not logged in / bad credentials, `403` logged in but not allowed, `404` not found, `500` server bug.
- **REST** = URLs are nouns (`/api/requests`), the verb is the action. `PUT /api/requests/5` = "update request 5".
- *Where:* every route file; every controller picks a status code deliberately (e.g. 401 for wrong password, 403 when you try to answer someone else's request).

## JSON
Text format for data: `{"name":"Aarav"}`. `express.json()` turns the request body into `req.body`; `res.json(...)` writes JSON back. Axios does the reverse in the browser.

## SPA (Single Page Application)
The server sends **one** HTML file (`index.html`). React then swaps components in and out. React Router changes the URL without reloading the page.
- *Where:* `client/index.html` has `<div id="root">`; `main.jsx` mounts React there; `App.jsx` lists routes.

## CORS
Browsers refuse JavaScript on `localhost:5173` to read responses from `localhost:5000` (different origin) unless the server says it's allowed. `app.use(cors())` adds those headers.
- *Where:* `app.js`. Note: `cors()` with no options allows **all** origins - fine for a mini project, in production we'd restrict it to our client's URL.

## Middleware (Express)
A function `(req, res, next)` that runs **before** the controller. It can stop the request (send a response) or call `next()` to continue.
- *Where:* `express.json()`, `cors()`, `verifyToken`, `isAdmin`. Order in a route: `router.get('/users', verifyToken, isAdmin, controller.getUsers)` - first logged in? then admin? then the logic.

## Authentication vs Authorization
- **Authentication** = who are you? (login, `verifyToken`)
- **Authorization** = what may you do? (`isAdmin`, "only the receiver can accept", "delete only my own skill")

## Password hashing (bcrypt)
- **Encryption** can be reversed with a key. **Hashing** cannot be reversed.
- We never store the password, only `bcrypt.hash(password, 10)`. At login, `bcrypt.compare(plain, hash)` checks it.
- bcrypt adds a random **salt** (so two users with the same password get different hashes) and is deliberately **slow** (the `10` = cost; makes brute force expensive).
- *Where:* `authController.js`. The login response never includes `password_hash`.

## JWT (JSON Web Token)
- A signed string with three parts `header.payload.signature`. Our payload: `{id, role, exp}`.
- The server signs it with `JWT_SECRET`. Anyone can **read** the payload, but nobody can **change** it without breaking the signature.
- After login, the client sends it on every request: `Authorization: Bearer <token>`. `verifyToken` checks the signature and expiry (`expiresIn: '1h'`).
- **Stateless**: the server stores no sessions; the token itself proves who you are.
- *Where:* `makeToken` in `authController.js`, `verifyToken.js`.
- *Why put `role` in it?* So `isAdmin` needs no database call. Trade-off: if a role changed, old tokens keep the old role until they expire (1 hour).

## localStorage
Browser storage that survives refresh. We save `token` and `user` there after login; logout removes them.
- *Trade-off:* JavaScript on the page can read it, so an XSS bug could steal the token. The safer alternative is an httpOnly cookie (more setup). We chose localStorage for simplicity.

## SQL concepts
- **Primary key** (`id INT AUTO_INCREMENT PRIMARY KEY`): unique row id.
- **Foreign key**: a column that must match an id in another table (`user_skills.user_id -> users.id`). The database refuses orphan rows.
- **ON DELETE CASCADE**: deleting a user automatically deletes their rows in `user_skills` and `requests`. This is why admin "delete user" needs just one query.
- **UNIQUE**: no duplicates (`users.email`, `skills.name`, and the combination `(user_id, skill_id, type)`).
- **ENUM**: column can only hold listed values (`role`, `type`, `status`).
- **JOIN**: combine rows from two tables by a matching column (e.g. `user_skills` + `skills` to show skill *names*).

## SQL injection and `?` placeholders
If you build SQL by gluing strings (`"... WHERE email = '" + email + "'"`), an attacker can type SQL into the form. With `db.query('... WHERE email = ?', [email])` the driver sends values **separately** from the SQL text, so input is always treated as data.
- *Where:* every query in every controller.

## Connection pool
Opening a DB connection is slow. `mysql.createPool({connectionLimit: 10})` keeps up to 10 open and lends them to queries. We create **one** pool in `db.js` and `require` it everywhere (Node caches modules, so it's shared).

## Environment variables and `.env`
Secrets and machine-specific settings live in `server/.env` (git-ignored). `.env.example` shows the names without real values. `dotenv` loads them into `process.env`.

## async/await and try/catch
DB calls and HTTP calls take time and return Promises. `await` pauses the function until the result arrives. `try/catch` handles failure: in controllers the catch sends `500 Something went wrong` and logs the error.

## React basics used
- **Component**: a function returning JSX (HTML-like markup).
- **State** (`useState`): data that, when changed, re-renders the component. e.g. `const [matches, setMatches] = useState([])`.
- **Effect** (`useEffect(fn, [])`): runs code after the first render - used to fetch data once when a page opens. The empty `[]` means "only once".
- **Controlled input**: `value={email} onChange={e => setEmail(e.target.value)}` - state is the single source of truth for the field.
- **Conditional rendering**: `{error && <p>{error}</p>}`, `cond ? A : B`.
- **Lists**: `array.map(item => <tr key={item.id}>...)`. The `key` helps React track rows.
- **React Router**: `<Routes>/<Route>` maps URL to component, `<Link>/<NavLink>` navigate without reload, `useNavigate()` redirects from code.
