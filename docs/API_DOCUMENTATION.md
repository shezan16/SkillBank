# SkillBank REST API

Base URL: `http://localhost:8080`

All endpoints except the public auth endpoints need a token:

```
Authorization: Bearer <jwt>
Content-Type: application/json
```

Error body:

```json
{
  "timestamp": "2026-12-09T21:30:30Z",
  "status": 403,
  "error": "Forbidden",
  "message": "Your student account must be verified before you can use this feature",
  "path": "/api/posts/feed"
}
```

Validation errors add `fieldErrors: { "email": "must be a well-formed email address" }`.

Common statuses: `400` invalid input, `401` missing/expired token, `403` wrong role or unverified account,
`404` not found, `409` duplicate or conflict.

---

## Authentication — `/api/auth`

| Method | Path | Body | Notes |
| --- | --- | --- | --- |
| POST | `/register` | `fullName, email, studentId, university, department, semester, password, confirmPassword` | Creates `PENDING` student, returns token |
| POST | `/login` | `email, password` | Returns token + profile |
| GET | `/me` | — | Current profile |
| POST | `/forgot-password` | `email` | No account enumeration; dev returns `resetToken` when enabled |
| POST | `/reset-password` | `token, password, confirmPassword` | Token is single use, expires in 1 hour |
| POST | `/logout` | — | Stateless; the client discards the token |

Auth response:

```json
{
  "token": "eyJ...",
  "user": { "id": 2, "fullName": "Aisha Rahman", "status": "VERIFIED", "...": "..." }
}
```

---

## Profiles — `/api`

| Method | Path | Body / query |
| --- | --- | --- |
| GET | `/profile/me` | — |
| PUT | `/profile/me` | `fullName, bio, githubUrl, linkedinUrl, portfolioUrl, university, department, semester, profilePicture, coverImage` |
| GET | `/profiles/{userId}` | — |
| POST | `/profile/skills` | `{ "name": "Python", "type": "TEACH" }` |
| DELETE | `/profile/skills?skillId=3&type=LEARN` | — |
| GET | `/skills?q=py` | Skill catalogue suggestions |
| POST | `/files/upload` | multipart `file` (JPEG/PNG/WEBP/GIF, max 5 MB) → `{ "url": "/api/files/x.jpg" }` |
| GET | `/files/{filename}` | Public image delivery |

Only the owner can edit a profile. Emails are shown only to the owner and to admins.

---

## Posts — `/api/posts`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/feed?page=0&size=10` | Author, connections, followed students, public posts; newest first |
| GET | `/saved?page=0&size=10` | Saved posts |
| GET | `/search?q=java&page=0` | Public posts and your own posts |
| GET | `/user/{userId}?page=0&size=10` | Profile posts, filtered by visibility |
| GET | `/{id}` | Single post with access check |
| POST | `/` | `{ content, visibility, images[], sharedPostId }` |
| PUT | `/{id}` | `{ content, visibility }`, owner only |
| DELETE | `/{id}` | Owner or admin |
| POST | `/{id}/like` | Toggles; returns `{ liked, likeCount }` |
| GET | `/{id}/comments` | Oldest first |
| POST | `/{id}/comments` | `{ content }` |
| PUT | `/comments/{commentId}` | Owner only |
| DELETE | `/comments/{commentId}` | Comment owner, post owner or admin |
| POST | `/{id}/save` / DELETE `/{id}/save` | Saved posts |

Visibility values: `PUBLIC`, `CONNECTIONS_ONLY`, `PRIVATE`.

Image URLs come from `POST /api/files/upload`. Up to four images per post are shown by the UI.

---

## Network — `/api/network`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/` | `{ connections, incomingRequests, outgoingRequests, suggestions, following }` |
| POST | `/requests/{userId}` | No self requests, no duplicates, target must be verified |
| POST | `/requests/{id}/accept` | Receiver only |
| POST | `/requests/{id}/reject` | Receiver only |
| DELETE | `/requests/{id}` | Sender only, pending only |
| DELETE | `/connections/{id}` | Either participant |
| POST | `/follow/{userId}` / DELETE `/follow/{userId}` | Follow / unfollow |

---

## Skill exchange — `/api/exchanges`

| Method | Path | Body |
| --- | --- | --- |
| GET | `/` | `{ exchanges, matches, popularSkills }` |
| POST | `/` | `{ recipientId, teachSkillId, learnSkillId, message }` |
| PATCH | `/{id}/status` | `{ "status": "ACCEPTED" }` |
| POST | `/{id}/review` | `{ rating: 1-5, comment }` after `COMPLETED` |

Statuses: `PENDING`, `ACCEPTED`, `REJECTED`, `COMPLETED`, `CANCELLED`.
Only the receiver accepts or rejects. Only `ACCEPTED` exchanges can be completed.

---

## Communities — `/api/communities`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `?q=&mine=false&page=0&size=12` | Search or own communities |
| POST | `/` | `{ name, description, category, coverImage }` (verified students) |
| GET | `/{id}` | Community, members, discussions, `canModerate` |
| PUT | `/{id}` | Owner or moderator |
| DELETE | `/{id}` | Owner or admin; removes members and discussions |
| POST | `/{id}/join` / DELETE `/{id}/join` | Join / leave |
| POST | `/{id}/posts` | `{ content }` — members only |
| DELETE | `/posts/{postId}` | Author, moderator, owner or admin |
| PATCH | `/{id}/members/{userId}` | `{ "role": "MODERATOR" }`, owner only |
| DELETE | `/{id}/members/{userId}` | Owner or moderator; the owner cannot be removed |

Roles: `OWNER`, `MODERATOR`, `MEMBER`. The creator becomes `OWNER` on creation.

---

## Projects — `/api/projects`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `?q=&status=OPEN&page=0&size=10` | Public project list |
| GET | `/mine` | Owner or member projects |
| POST | `/` | `{ title, description, teamSize, deadline, requiredSkills[] }` |
| GET | `/{id}` | Owner sees applications |
| PATCH | `/{id}/status` | `{ "status": "IN_PROGRESS" }`, owner only |
| DELETE | `/{id}` | Owner or admin |
| POST | `/{id}/apply` | `{ message }`; not the owner, not a member, one application |
| POST | `/{id}/applications/{applicationId}/accept` | Owner only, capacity checked |
| POST | `/{id}/applications/{applicationId}/reject` | Owner only |
| DELETE | `/{id}/members/{userId}` | Owner or admin |

Statuses: `OPEN`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`. The team fills up → status becomes `IN_PROGRESS`.

---

## Messaging — `/api/messages`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/conversations` | Other student, last message, unread count |
| POST | `/conversations` | `{ userId }` — creates or returns the conversation |
| GET | `/conversations/{id}?page=0&size=50` | Marks incoming messages as read |
| POST | `/conversations/{id}/messages` | `{ content }` |
| POST | `/conversations/{id}/read` | Explicit read marker |
| GET | `/unread-count` | Total unread messages |

Only the two participants can read or write a conversation. New messages create a notification.
Real-time delivery (WebSocket) is a later phase; the UI refreshes the open thread.

---

## Notifications — `/api/notifications`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `?page=0&size=20` | `{ items, unreadCount, last }` — own notifications only |
| GET | `/unread-count` | `{ count }` |
| POST | `/{id}/read` | Own notification only |
| POST | `/read-all` | Marks all own notifications |

Types: `POST_LIKE`, `POST_COMMENT`, `CONNECTION_REQUEST`, `CONNECTION_ACCEPTED`, `NEW_MESSAGE`,
`SKILL_EXCHANGE_REQUEST`, `SKILL_EXCHANGE_ACCEPTED`, `PROJECT_APPLICATION`,
`PROJECT_APPLICATION_ACCEPTED`, `COMMUNITY_JOIN`, `VERIFICATION_RESULT`.

---

## Search — `/api/search`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/students?q=&university=&department=&page=0&size=12` | Name, email, university, department and skill names |
| GET | `/posts?q=` | Public posts |
| GET | `/communities?q=` | Name and description |
| GET | `/projects?q=` | Title and description |

---

## Reports — `/api/reports`

| Method | Path | Body |
| --- | --- | --- |
| POST | `/` | `{ targetType: "POST" | "COMMENT" | "USER" | "COMMUNITY" | "PROJECT", targetId, reason }` |

---

## Admin — `/api/admin` (role `ADMIN` only)

| Method | Path | Body / notes |
| --- | --- | --- |
| GET | `/stats` | Students, verification counts, posts, communities, projects, reports |
| GET | `/students?status=PENDING&page=0&size=20` | Student rows |
| PATCH | `/students/{id}/status` | `{ status: "VERIFIED" \| "REJECTED" \| "SUSPENDED" \| "PENDING", reason }` |
| GET | `/posts?page=0&size=20` | All posts |
| DELETE | `/posts/{id}` | Remove a post |
| GET | `/communities?page=0&size=20` | All communities |
| DELETE | `/communities/{id}` | Remove a community |
| GET | `/reports?status=OPEN` | Reported content |
| PATCH | `/reports/{id}` | `{ status: "RESOLVED" \| "DISMISSED" }` |

Admin accounts cannot be created from `/api/auth/register`. They are bootstrapped from
`ADMIN_EMAIL` / `ADMIN_PASSWORD`. Admin rows are protected from status changes on this screen.
