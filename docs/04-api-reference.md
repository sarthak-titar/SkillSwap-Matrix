# 04 - API reference

Base URL: `http://localhost:5000/api`. Bodies are JSON. "Auth" means header `Authorization: Bearer <token>`. Every error body is `{ "message": "..." }`.

| Method | Path | Auth | Body | Success | Errors |
|---|---|---|---|---|---|
| POST | /auth/register | none | `{name,email,password}` | 201 `{token,user}` | 400 missing field / password < 6 / email used |
| POST | /auth/login | none | `{email,password}` | 200 `{token,user}` | 400 missing, 401 wrong email or password |
| GET | /auth/me | token | - | 200 `{id,name,email,role}` | 401, 404 |
| GET | /skills | token | - | 200 `[{id,name}]` | 401 |
| GET | /my-skills | token | - | 200 `[{id,type,skill_name}]` | 401 |
| POST | /my-skills | token | `{skill_id,type}` type = teach/learn | 201 `{message}` | 400 invalid / already added |
| DELETE | /my-skills/:id | token | - | 200 `{message}` | 401 |
| GET | /matches | token | - | 200 `[{user_id,user_name,skill_id,skill_name}]` | 401 |
| POST | /requests | token | `{to_user_id,skill_id}` | 201 `{message}` | 400 missing / self / duplicate |
| GET | /requests | token | - | 200 `{sent:[...],received:[...]}` each `{id,status,other_name,skill_name,other_email}` | 401 |
| PUT | /requests/:id | token (receiver) | `{status}` accepted/rejected | 200 `{message}` | 400 bad status, 403 not yours |
| POST | /contact | none | `{name,email,message}` | 201 `{message}` | 400 missing |
| GET | /admin/users | token + admin | - | 200 `[{id,name,email,role}]` | 401, 403 |
| DELETE | /admin/users/:id | token + admin | - | 200 `{message}` | 400 self-delete, 403 |

`other_email` is `null` unless the request is `accepted`. Any endpoint can also return `500 Something went wrong`.

## Try it with curl
```bash
# login (seed user)
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"aarav@skillswap.test","password":"Student@123"}'

# use the token from the response
curl http://localhost:5000/api/matches -H "Authorization: Bearer <paste token>"

# send a request (Diya has id 3, MySQL has id 6)
curl -X POST http://localhost:5000/api/requests \
  -H "Authorization: Bearer <paste token>" -H "Content-Type: application/json" \
  -d '{"to_user_id":3,"skill_id":6}'
```
(On Windows cmd use double quotes with escaped inner quotes, or use Postman.)

## Status code cheat sheet used in this project
201 created - 400 bad input - 401 not logged in / wrong credentials - 403 not allowed - 404 user missing - 500 server error.
