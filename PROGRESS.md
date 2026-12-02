# Progress

Tick a step when it works. Add a short note.

- [x] 1. New schema and seed loaded in MySQL (5 tables, 5 users, 8 skills)
- [x] 2. Server: register, login, `/auth/me` with JWT in JSON, `verifyToken`, `isAdmin`
- [x] 3. Client: Login, Register, Navbar using `localStorage`
- [x] 4. Skills: `/skills`, `/my-skills` + My Skills page
- [x] 5. Matches: `/matches` + Matches page
- [x] 6. Requests: send, list, accept/reject + Requests page
- [x] 7. Admin: `/admin/users` + Admin page
- [x] 8. About page, Contact page + `/contact`
- [x] 9. Click through the demo script in the browser and tidy the CSS

## Notes
- All server endpoints were tested with curl (login, wrong password, no token, 403 for student on admin, only receiver can accept a request, role cannot be set on register).
- Client builds with `npm run build`. Demo script clicked through in Chrome, all 7 steps work. Added a top margin on `h2` so headings are not stuck to the form above.
- Sending the same request twice is blocked ("You already sent this request"), and Matches shows that message.
- Test data from the click-through was removed, DB is back to seed state plus nothing extra.
