# 07 - Demo script, roles and viva Q&A

## Setup before the demo
1. MySQL running; reset data: `mysql -u root -p < database\schema.sql` then `< database\seed.sql`.
2. `server/.env` created from `.env.example` (real DB password, long random `JWT_SECRET`).
3. Terminal 1: `cd server && npm run dev` (port 5000). Terminal 2: `cd client && npm run dev` (port 5173).
4. Login: admin `admin@shivam.com` / `12345678`. Register two students to demo matches.

## Demo script (about 5 minutes)
1. Home, About, Contact - send a contact message (public pages, no login).
2. Register a new student -> lands on My Skills. *Say:* password hashed, token saved.
3. Add one skill to teach, one to learn.
4. Login as the student who wants a skill the other teaches -> Matches shows them -> Send request. Try again -> "already sent" error.
5. Login as the other student -> Requests -> Accept. Show "See contact details".
6. Login as admin -> Admin page -> delete a student. *Say:* cascade removes their data.
7. Logout -> open `/my-skills` -> redirected to login. Open dev tools -> show `Authorization` header on a request.

## Who explains what (3 people)
- **Person 1**: database (`02`), auth, JWT, middleware (`03` auth part, `01` JWT/bcrypt).
- **Person 2**: skills, matches (SQL join), requests - server and pages (`03`, `05`, flows 4-7).
- **Person 3**: admin, contact, routing, styling, overall architecture and demo (`00`, `05`, flows 8-10).
Everyone should be able to explain `00-overview.md` and the "journey of one request".

## Likely questions and short answers

**Why React and not plain HTML/JS?** Components + state: when data changes, the UI updates automatically; routing without page reloads.

**What is JWT and why use it?** A signed token containing user id and role. Server verifies the signature, so it needs no session storage. Expires in 1 hour.

**Can a user edit the token to become admin?** No. Changing the payload breaks the signature, and `jwt.verify` fails. The secret lives only on the server.

**Why bcrypt and not SHA-256 / encryption?** Hashing is one-way; bcrypt is slow and salted, which defeats brute force and rainbow tables. Encryption can be reversed, so it's wrong for passwords.

**How do you prevent SQL injection?** Parameterised queries (`?` + values array); input is never concatenated into SQL.

**How do you stop a student opening the admin page?** UI hides the link, but the real check is `verifyToken` + `isAdmin` on the server routes (403).

**How do you stop someone answering another person's request?** `UPDATE ... WHERE id = ? AND to_user_id = <my id from the token>`; zero rows changed -> 403.

**How can someone register as admin?** They can't; register hard-codes `student` and ignores any role in the body.

**What happens when a user is deleted?** Foreign keys with `ON DELETE CASCADE` delete their skills and requests automatically.

**Why store `token` in localStorage? Is it safe?** Simple and persists across refresh, but readable by JavaScript, so an XSS bug could steal it. Production option: httpOnly cookies.

**Difference between 401 and 403?** 401: not authenticated (no/invalid token or wrong password). 403: authenticated but not allowed.

**Why a connection pool?** Reuses open DB connections instead of opening one per query.

**Why separate routes and controllers?** Routes map URLs and attach middleware; controllers hold logic. Easier to read and change.

**What does `useEffect(..., [])` do?** Runs the code once after the first render; used to load data when a page opens.

**What is CORS and why enable it?** Browser rule blocking cross-origin calls (5173 -> 5000) unless the server permits it.

**How do matches work?** Self-join on `user_skills`: skills I want to learn that other users teach.

**Why does the email show only after acceptance?** Privacy: the SQL returns it only when `status = 'accepted'`.

## Honest limitations and improvement ideas
- No automated tests (only manual/curl checks).
- Token expiry isn't handled in the UI (user sees an error; should redirect to login).
- `cors()` is fully open; API base URL is hard-coded in `api.js`.
- Token/header code is repeated in every page (an axios interceptor would centralise it).
- No server check that `to_user_id`/`skill_id` exist or that the person truly teaches the skill.
- Rejected requests cannot be re-sent; no way to cancel a request.
- Admin can only list/delete users; contact messages are not viewable in the UI.
- No pagination, no rate limiting on login, no password reset.
