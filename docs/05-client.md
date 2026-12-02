# 05 - Client (`client/`)

## Boot sequence
1. `index.html` has `<div id="root">` and loads `/src/main.jsx` (`type="module"`).
2. `main.jsx` does `ReactDOM.createRoot(...).render(<BrowserRouter><App/></BrowserRouter>)`. `BrowserRouter` must wrap everything that uses routing hooks/links. It also imports `index.css` so styles apply globally.
3. `App.jsx` renders the permanent layout - `<Navbar/>`, `<main>` containing `<Routes>`, `<Footer/>`. Only the part inside `<Routes>` changes when the URL changes.

## `vite.config.js`
Enables the React plugin (JSX support) and fixes the dev port to 5173 with `strictPort: true` (fail instead of silently picking another port, because the server's CORS and our docs assume 5173).

## `services/api.js`
```js
const api = axios.create({ baseURL: 'http://localhost:5000/api' });
```
One shared axios instance, so each page writes `api.get('/matches')` instead of the full URL. (The URL is hard-coded; for deployment it would move to an env variable.)

## Login state - how the app "remembers" you
- **Login/Register success** -> `localStorage.setItem('token', ...)` and `'user'` (JSON string).
- **Each protected request** -> `headers: { Authorization: 'Bearer ' + token }` written in the page.
- **Protected pages** -> inside `useEffect`, `if (!localStorage.getItem('token')) navigate('/login')`.
- **Logout** (Navbar) -> remove both keys, `navigate('/login')`.

**Important idea:** this redirect is only for user-friendliness. Real security is on the server: without a valid token the API answers 401 anyway. Likewise the Admin link is hidden for students, but the server's `isAdmin` is what actually blocks them.

## Components

### `Navbar.jsx`
Reads `user` from `localStorage` on each render (`JSON.parse`). Shows: Home/About/Contact always; My Skills/Matches/Requests if logged in; Admin only if `user.role === 'admin'`; user name + Logout if logged in, else Login/Register. `NavLink` highlights the active page; `Link` is used for the brand. `end` on the Home NavLink stops it being "active" on every page.
*Limitation:* it reads localStorage rather than React state, so it updates because `navigate()` causes a re-render after login/logout.

### `Footer.jsx`
Static text.

## Pages

| Page | Route | What it does |
|---|---|---|
| Home | `/` | Welcome; button goes to Matches if token exists, else Register |
| About | `/about` | Static explanation of how the site works |
| Contact | `/contact` | Controlled form -> `POST /contact`; shows success message and clears fields |
| Login | `/login` | Form -> `POST /auth/login` -> save token/user -> go to `/my-skills` |
| Register | `/register` | Checks empty fields and length >= 6 in the browser first (saves a round trip), then `POST /auth/register`, saves token/user, go to `/my-skills` |
| MySkills | `/my-skills` | Loads all skills (dropdown) + my skills; add form (skill + teach/learn); Remove button per row |
| Matches | `/matches` | Loads matches; "Send request" per row; shows success or the server's error message |
| Requests | `/requests` | Two tables: received (Accept/Reject while pending) and sent; accepted rows show "See contact details" which reveals the email |
| Admin | `/admin` | Table of all users; Delete button shown only for `student` rows; shows errors if you aren't admin |
| NotFound | `*` | 404 page; the `*` route catches any URL no other route matched |

### Patterns repeated in the pages (learn once)
```js
const [data, setData] = useState([]);       // state
useEffect(() => { ...load...; }, []);       // fetch once on open
try { await api.get(...) } catch (err) {    // call + error handling
  if (err.response) setError(err.response.data.message);   // server answered with an error
  else setError('Cannot reach the server');                // no answer at all
}
```
- `err.response` exists when the server replied (4xx/5xx); it is missing when the network/server is down.
- After a change (add/delete/answer), the page calls its load function again to refresh the list from the server - simple and always correct.
- `e.preventDefault()` in form handlers stops the browser's default full-page form submit.
- `key` props on `.map()` rows: `item.id`, or `user_id + '-' + skill_id` in Matches (one person may teach several wanted skills).

### Page notes worth knowing
- **MySkills**: select values are strings; the server accepts them. Duplicate/invalid errors come back as 400 messages and display under the form.
- **Requests**: `shownId` state stores which row's email is revealed. The email is already in the data (only for accepted rows); the button is a small UI nicety, not a security feature.
- **Admin**: `handleDelete` reloads users afterwards; self-delete is prevented on the server, and the UI also hides Delete for admin rows.

## `index.css`
One file. CSS variables in `:root` hold colours and spacing (`--color-accent`, `--space-3`...), so the theme can be changed in one place. Sections: layout (flex column so the footer sits at the bottom, `.container` max-width 1000px), navbar, forms (`.form-page`), tables, buttons (`.btn`, `.btn-danger`), messages (`.error`, `.success`, `.muted`).

## Why plain React and not extra libraries
No Redux/Context/custom hooks: only a handful of pages, each owns its own data. This keeps the code readable for a beginner team; the cost is some repeated token/header code.
