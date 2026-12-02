# CDAC SkillSwap - Plan

## Idea
Every student is good at some skills and weak at others. On SkillSwap a student adds the skills they can **teach** and the skills they want to **learn**. The site shows **matches** (students who teach what I want to learn). I can send a **request**, and the other student can accept or reject it.

## Features
1. Register and login (password hashing, JWT token)
2. Logout
3. My Skills: add and remove skills (teach / learn)
4. Matches: students who teach a skill I want to learn
5. Requests: send a request, see sent and received requests, accept or reject
6. Admin: see all users and delete a student
7. About page and Contact page (contact form saves a message in the database)

## Roles
- `student`: everything above except Admin
- `admin`: can also open the Admin page

## Database (5 tables, see `database/schema.sql`)
| Table | Columns |
|---|---|
| users | id, name, email, password_hash, role |
| skills | id, name |
| user_skills | id, user_id, skill_id, type (teach/learn) |
| requests | id, from_user_id, to_user_id, skill_id, status (pending/accepted/rejected) |
| contact_messages | id, name, email, message |

## API (all start with `/api`)
| Method | Path | Who | What |
|---|---|---|---|
| POST | /auth/register | anyone | create student, returns token and user |
| POST | /auth/login | anyone | returns token and user |
| GET | /auth/me | logged in | current user |
| GET | /skills | logged in | all skills |
| GET | /my-skills | logged in | my skills |
| POST | /my-skills | logged in | add a skill `{skill_id, type}` |
| DELETE | /my-skills/:id | logged in | remove my skill |
| GET | /matches | logged in | students who teach what I want to learn |
| POST | /requests | logged in | send request `{to_user_id, skill_id}` |
| GET | /requests | logged in | `{ sent, received }` |
| PUT | /requests/:id | receiver only | `{status}` accepted or rejected |
| POST | /contact | anyone | save a contact message |
| GET | /admin/users | admin | list users |
| DELETE | /admin/users/:id | admin | delete a user |

## Pages (React)
Home, About, Contact, Login, Register, My Skills, Matches, Requests, Admin, Not Found.
Pages that need login send the user to `/login` when there is no token in `localStorage`.

## Folder structure
```
client/src/  pages/  components/ (Navbar, Footer)  services/api.js  App.jsx  main.jsx  index.css
server/src/  routes/  controllers/  middleware/ (verifyToken, isAdmin)  config/db.js  app.js
database/    schema.sql  seed.sql
```

## Demo script
1. Open Home, About, Contact. Send a contact message.
2. Register a new student, land on My Skills.
3. Add a skill to teach and a skill to learn.
4. Login as a student who wants a skill another student teaches: Matches shows them. Send a request.
5. Login as the other student: Requests shows it. Accept it.
6. Login as admin: open Admin, delete a student.
7. Logout and try to open `/my-skills` (goes to login).

## Work split (3 people)
- Person 1: database, auth (register, login, middleware)
- Person 2: skills, matches, requests (server and pages)
- Person 3: admin, contact, About, styling, testing and demo
