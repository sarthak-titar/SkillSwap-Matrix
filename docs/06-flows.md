# 06 - End-to-end flows

Each flow lists the files in the order they run.

## 1. Register
1. `Register.jsx` `handleSubmit`: browser checks (empty fields, length >= 6).
2. `api.post('/auth/register', {name,email,password})` -> `authRoutes.js` -> `authController.register`.
3. Server: validate -> email already used? -> `bcrypt.hash` -> INSERT as `student` -> `makeToken`.
4. Response `201 {token, user}`.
5. `Register.jsx` saves both in `localStorage`, `navigate('/my-skills')`.
**Why check twice (client and server)?** Client check = fast feedback. Server check = the real rule (anyone can bypass the browser).

## 2. Login
1. `Login.jsx` -> `POST /auth/login`.
2. `authController.login`: find by email -> `bcrypt.compare` -> same 401 message for either failure.
3. Response `{token, user}` -> saved in `localStorage` -> go to `/my-skills`. Navbar now shows the logged-in links.

## 3. Calling a protected API (applies to flows 4-8)
Page adds `Authorization: Bearer <token>` -> route runs `verifyToken` -> `req.user` set -> controller uses `req.user.id`.
If the token is missing/expired/tampered: 401, the page shows "Could not load ...". (After 1 hour the token expires; the user must log in again. We don't auto-redirect on expiry.)

## 4. Add a skill
1. `MySkills.jsx` loads `/skills` (dropdown) and `/my-skills` on open.
2. User picks skill + Teach/Learn -> `POST /my-skills {skill_id, type}`.
3. `addMySkill` validates, checks duplicate, inserts with the token's user id.
4. Page calls `loadMySkills()` to refresh the table.
**Remove**: `DELETE /my-skills/:id` with `WHERE id = ? AND user_id = ?`.

## 5. See matches
`Matches.jsx` -> `GET /matches` -> self-join query (see `02-database.md`) -> table of "Student / Can teach".
Empty list shows a hint to add "learn" skills.

## 6. Send a request
1. Click "Send request" -> `POST /requests {to_user_id: match.user_id, skill_id: match.skill_id}`.
2. `sendRequest`: not yourself, not a duplicate -> INSERT (`pending`).
3. Page shows "Request sent to <name>" or the server's error (e.g. "You already sent this request").

## 7. Receiver answers
1. Receiver opens `/requests` -> `GET /requests` -> `{sent, received}`.
2. Pending rows show Accept/Reject -> `PUT /requests/:id {status}`.
3. `updateRequest`: `UPDATE ... WHERE id = ? AND to_user_id = ?`; no row changed -> 403.
4. Page reloads. Now **both** people see `accepted`, and `other_email` is filled in, so "See contact details" reveals the other's email.

## 8. Admin deletes a user
1. Admin opens `/admin` (link visible only for admin) -> `GET /admin/users` (`verifyToken` -> `isAdmin`).
2. Delete -> `DELETE /admin/users/:id` -> self-delete blocked -> `DELETE FROM users` -> `CASCADE` removes that user's skills and requests.
3. A student calling these URLs directly gets `403 Only admin can do this`.

## 9. Contact form
`Contact.jsx` -> `POST /contact` (public) -> INSERT into `contact_messages` -> success text, form cleared.

## 10. Logout
Navbar button: remove `token` and `user` from `localStorage`, `navigate('/login')`. There is no server call - the JWT is stateless; it simply stops being sent (it would technically stay valid until it expires in 1 hour).

## 11. Trying to open a protected page without login
Visit `/my-skills` with no token -> the page's `useEffect` finds no token -> `navigate('/login')`. And even if someone bypassed this, the API would return 401.
