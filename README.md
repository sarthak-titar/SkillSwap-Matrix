# SkillSwap Matrix (Independent Working Copy)

A peer-to-peer student skill-exchange application. Students can list skills they can teach and skills they want to learn, discover matching students, and send/receive learning requests. An admin can manage users and the skill catalogue.

> **Project provenance:** This repository is an independent Git repository created from the supplied CDAC-SkillSwap team-project ZIP. The original implementation was created collaboratively by the original project team. This copy does not imply that the original code was written solely by the current repository owner. Keep the original team/project acknowledgement and describe only the features you personally implement or maintain in your resume.

## Technology stack

- **Frontend:** React 18, Vite, React Router, Axios, CSS
- **Backend:** Node.js, Express, MySQL2, bcrypt, JSON Web Token
- **Database:** MySQL 8

## Requirements

- Node.js 18 or newer (Node 20 LTS recommended)
- npm
- MySQL Server 8

## Run locally (Windows / macOS / Linux)

### 1. Create the database

Open MySQL Workbench or a MySQL terminal and run the SQL files in this order:

1. `database/schema.sql`
2. `database/seed.sql`

**Warning:** `schema.sql` contains `DROP DATABASE IF EXISTS skillswap;`. Running it again deletes the existing `skillswap` database before recreating it. Back up any data you need first.

Command-line alternative (from the repository root):

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

### 2. Configure and start the backend

```bash
cd server
# Windows PowerShell: Copy-Item .env.example .env
# macOS/Linux: cp .env.example .env
npm install
```

Edit `server/.env` and enter the credentials for your local MySQL instance:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=skillswap
JWT_SECRET=replace_with_a_long_random_secret
```

Start the API:

```bash
npm run dev
```

The API listens at `http://localhost:5000`. Keep this terminal open.

### 3. Start the frontend

Open a second terminal from the repository root:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Demo account

| Role | Email | Password |
|---|---|---|
| Admin | `admin@sarthak.com` | `12345678` |

New registrations are assigned the `student` role. Change demo credentials before deploying this application anywhere public.

## Main features

- Student registration and login using hashed passwords and JWT authentication
- Add and remove skills under **Teach** or **Learn**
- Find students who teach skills you want to learn
- Send learning requests and accept or reject received requests
- Contact form message submission
- Admin user listing and deletion

## Repository layout

```text
client/       React + Vite frontend
server/       Express REST API
database/     MySQL schema and seed data
docs/         Project guide and technical notes
ATTRIBUTION.md  Project provenance and contribution notes
```

## API route overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register a student |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user (JWT required) |
| GET | `/api/skills` | List skills (JWT required) |
| GET/POST | `/api/my-skills` | View/add own skills (JWT required) |
| DELETE | `/api/my-skills/:id` | Remove own skill (JWT required) |
| GET | `/api/matches` | Find skill matches (JWT required) |
| GET/POST | `/api/requests` | View/send requests (JWT required) |
| PUT | `/api/requests/:id` | Accept/reject a request (JWT required) |
| POST | `/api/contact` | Submit a contact message |
| GET/DELETE | `/api/admin/users` | Admin user management (admin JWT required) |

## Before publishing

1. Create a new **empty** repository under your own GitHub account.
2. Do not copy the original `.git` history; this ZIP already contains source files rather than the original Git history.
3. Review the source, run it locally, and make your own documented changes.
4. Keep `ATTRIBUTION.md` and credit the original team/project.
5. Never commit `.env`, passwords, access tokens, or database dumps containing real personal data.

This repository is a learning/demo project and has not been security-audited for production deployment.
