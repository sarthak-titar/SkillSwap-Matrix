# CDAC SkillSwap

Small WPT mini project made by CDAC students. Students add skills they can teach and skills they want to learn, see matches, and send requests. Plan is in `PLAN.md`, steps in `PROGRESS.md`.

## Stack
- `client/`: React (Vite), React Router, Axios, plain CSS (one `index.css`)
- `server/`: Node.js, Express, mysql2, bcrypt, jsonwebtoken, cors, dotenv
- `database/`: `schema.sql`, `seed.sql` (MySQL)

## Code style (important)
The code is written like a beginner student who learned web development for about 9 days. Keep it that way.
- Simple names (`user`, `result`, `skillId`), short files, a plain comment above each block.
- Only basics: `const`/`let`, normal functions, `async/await` with `try/catch`, `if` checks, `map` for lists.
- No classes, no custom hooks, no helper abstractions, no clever one-liners, no TypeScript.
- React: `useState`, `useEffect`, axios calls inside the page. Repeating code between pages is fine.
- Backend: routes -> controllers. Raw SQL with `?` placeholders written inside the controller functions.
- Validation is only a missing-field check plus basic messages. Do not add extra edge cases or "for later" code.
- Do not commit to git unless asked.

## Auth
- Register always creates a `student`. The role is never read from the request. Admin comes from seed data.
- Passwords are hashed with bcrypt.
- Login/register return `{ token, user }`. React saves them in `localStorage` and axios sends `Authorization: Bearer <token>`.
- Middleware: `verifyToken` (logged in?) and `isAdmin` (admin only).
- Logout = remove token and user from `localStorage`.

## Commands
- Server: `cd server && npm run dev` (port 5000)
- Client: `cd client && npm run dev` (port 5173)
- DB (no Workbench, use the mysql CLI from the project folder; mysql.exe is in `C:\Program Files\MySQL\MySQL Server 8.0\bin`):
  - `cmd /c "mysql -u root -p < database\schema.sql"`
  - `cmd /c "mysql -u root -p < database\seed.sql"`
- Server settings are in `server/.env` (copy `.env.example`).

## Sample logins
- Admin: `admin@shivam.com` / `12345678` (the only seeded user; students register themselves)
- Skills in the dropdown: CPP, OOPJ, WPT, ADS
