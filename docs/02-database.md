# 02 - Database (`database/schema.sql`, `seed.sql`)

MySQL database `skillswap`, 5 tables. Run `schema.sql` first (it **drops and recreates** the database - handy for resetting, dangerous on real data), then `seed.sql`.

## ER diagram
```
 users 1 ──< user_skills >── 1 skills
   │ 1                              │ 1
   │                                │
   ├──< requests (from_user_id)     │
   └──< requests (to_user_id)  >────┘ (skill_id)

 contact_messages   (stand-alone, no links)
```
`1 ──<` means one-to-many. `user_skills` is a **junction table**: a user has many skills and a skill belongs to many users (many-to-many), so we store each pair as a row.

## Tables

### users
| Column | Type | Why |
|--------|------|-----|
| id | INT AUTO_INCREMENT PK | unique id, goes in the JWT |
| name | VARCHAR(100) NOT NULL | shown in Navbar, matches, requests |
| email | VARCHAR(150) NOT NULL **UNIQUE** | login id; UNIQUE stops two accounts with one email |
| password_hash | VARCHAR(255) NOT NULL | bcrypt output (60 chars; 255 leaves room if the algorithm changes) |
| role | ENUM('student','admin') DEFAULT 'student' | the DB itself rejects any other value |

### skills
`id`, `name UNIQUE`. A fixed list (CPP, OOPJ, WPT, ADS) used for the dropdown. **Why a table and not free text?** So "java", "Java " and "JAVA" don't become three skills and matching works by id.

### user_skills
| Column | Why |
|--------|-----|
| user_id, skill_id | which user, which skill (both foreign keys, ON DELETE CASCADE) |
| type ENUM('teach','learn') | the same skill can be taught by one person and wanted by another |
| UNIQUE(user_id, skill_id, type) | the same user cannot add the same skill with the same type twice |

A user *can* have the same skill as both teach and learn (different `type`), which is allowed.

### requests
`from_user_id` (who asks), `to_user_id` (who is asked to teach), `skill_id`, `status ENUM('pending','accepted','rejected') DEFAULT 'pending'`. All three ids are foreign keys with CASCADE, so deleting a user also deletes their requests.

### contact_messages
`name`, `email`, `message TEXT`. Just stores what the Contact form sends. No foreign key because visitors need not be logged in. (There is no page to read them; they are viewable in MySQL.)

## Foreign keys and CASCADE - why it matters
`DELETE FROM users WHERE id = ?` is the only query the admin needs. Because of `ON DELETE CASCADE`, MySQL also removes that user's `user_skills` and `requests`. Without it, the delete would fail with a foreign key error, or we'd have to delete from three tables manually.

## Seed data
- 1 user: the admin (`admin@shivam.com` / `12345678`). The password column holds a **bcrypt hash**, not the text. Students register themselves.
- 8 skills.
- No user skills or requests are seeded.

## The matching query explained (`getMatches`)
```sql
SELECT users.id AS user_id, users.name AS user_name,
       skills.id AS skill_id, skills.name AS skill_name
FROM user_skills AS mine
JOIN user_skills AS theirs ON theirs.skill_id = mine.skill_id AND theirs.type = 'teach'
JOIN users  ON users.id  = theirs.user_id
JOIN skills ON skills.id = mine.skill_id
WHERE mine.user_id = ? AND mine.type = 'learn' AND theirs.user_id != ?
```
Read it in plain English:
1. `mine` = rows of **my** `user_skills` where `type='learn'` (what I want).
2. Join `user_skills` again as `theirs` (a **self-join**: same table twice, different roles) on the **same skill** where the other row has `type='teach'`.
3. Join `users` to get the teacher's name, `skills` to get the skill name.
4. `theirs.user_id != ?` removes myself (if I both teach and learn a skill, I shouldn't match myself).

Result: one row per (teacher, skill) pair. Example for Aarav (wants MySQL): `Diya - MySQL`.

## The contact-details query
In `getRequests`: `IF(requests.status = 'accepted', users.email, NULL) AS other_email`. The email is only returned by the **database query itself** when accepted - so a pending/rejected request can never leak an email, even if someone inspects the network response. (Privacy rule enforced on the server, not just hidden in the UI.)
