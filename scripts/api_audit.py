#!/usr/bin/env python3
"""SkillBank end-to-end API audit.

Runs against a live backend (dev profile). Creates isolated test students with a
unique suffix; it does not modify demo data except through normal API calls.

Usage:
    python scripts/api_audit.py [base-url]
"""

import json
import os
import sys
import time
import urllib.error
import urllib.request

BASE = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("API_BASE", "http://127.0.0.1:8080")
SUFFIX = str(int(time.time()))
PASSWORD = "Password@123"
NEW_PASSWORD = "Password@456"
results = []
failures = []


def call(method, path, token=None, body=None, expect=(200,), name="", files=None):
    url = BASE + path
    data = None
    headers = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    if files is not None:
        filename, ctype, content = files
        boundary = "----skillbankaudit"
        data = (
            f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"{filename}\"\r\n"
            f"Content-Type: {ctype}\r\n\r\n"
        ).encode() + content + f"\r\n--{boundary}--\r\n".encode()
        headers["Content-Type"] = f"multipart/form-data; boundary={boundary}"
    elif body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    request = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=25) as response:
            raw = response.read()
            status = response.status
            ctype = response.headers.get("Content-Type", "")
    except urllib.error.HTTPError as error:
        raw = error.read()
        status = error.code
        ctype = error.headers.get("Content-Type", "")
    except Exception as error:  # connection failure
        results.append((name, "ERROR", repr(error)))
        failures.append((name, "ERROR", repr(error)))
        return None, raw_none()

    payload = None
    if raw and "json" in ctype:
        try:
            payload = json.loads(raw)
        except json.JSONDecodeError:
            payload = None
    ok = status in expect
    results.append((name, "PASS" if ok else "FAIL", f"{method} {path} -> {status} (expected {expect})"))
    if not ok:
        failures.append((name, status, payload if payload is not None else raw[:200]))
    return status, payload


def raw_none():
    return None


def body_or_empty(payload):
    return payload if isinstance(payload, dict) else {}


def login(email, password=PASSWORD):
    status, payload = call("POST", "/api/auth/login", body={"email": email, "password": password},
                           name=f"login {email}")
    return (payload or {}).get("token")


def register(label, email, student_id, university="Audit University", department="Computer Science"):
    status, payload = call(
        "POST", "/api/auth/register",
        body={
            "fullName": f"Audit {label}",
            "email": email,
            "studentId": student_id,
            "university": university,
            "department": department,
            "semester": 3,
            "password": PASSWORD,
            "confirmPassword": PASSWORD,
        },
        expect=(201,),
        name=f"register {label}",
    )
    payload = payload or {}
    return payload.get("token"), (payload.get("user") or {}).get("id")


def admin_verify(admin, user_id, status="VERIFIED", reason=None):
    body = {"status": status}
    if reason:
        body["reason"] = reason
    return call("PATCH", f"/api/admin/students/{user_id}/status", token=admin, body=body,
                name=f"admin set {status} user {user_id}")


print(f"SkillBank API audit — {BASE} — run {SUFFIX}\n")

# ---------------------------------------------------------------- auth
_, admin_login = call("POST", "/api/auth/login", body={"email": "admin@skillbank.local", "password": "Admin@12345"},
                      name="admin login")
ADMIN = (admin_login or {}).get("token")

call("GET", "/api/posts/feed", expect=(401,), name="feed without token -> 401")
call("GET", "/api/posts/feed", token="garbage.token.value", expect=(401,), name="feed with bad token -> 401")
call("POST", "/api/auth/login", body={"email": "nobody@audit.test", "password": "WrongPass1"},
     expect=(401,), name="login unknown user -> 401")

email_a = f"audit.a.{SUFFIX}@uni.test"
email_b = f"audit.b.{SUFFIX}@uni.test"
email_c = f"audit.c.{SUFFIX}@uni.test"

A, id_a = register("A", email_a, "A" + SUFFIX[-6:])
B, id_b = register("B", email_b, "B" + SUFFIX[-6:])
C, id_c = register("C", email_c, "C" + SUFFIX[-6:])

call("POST", "/api/auth/register",
     body={"fullName": "Duplicate", "email": email_a, "studentId": "D" + SUFFIX[-6:],
           "university": "Audit University", "department": "CS", "semester": 1,
           "password": PASSWORD, "confirmPassword": PASSWORD},
     expect=(409,), name="duplicate email -> 409")
call("POST", "/api/auth/register",
     body={"fullName": "Weak", "email": f"weak.{SUFFIX}@uni.test", "studentId": "W" + SUFFIX[-6:],
           "university": "Audit University", "department": "CS", "semester": 1,
           "password": "short", "confirmPassword": "short"},
     expect=(400,), name="weak password -> 400")

call("GET", "/api/posts/feed", token=A, expect=(403,), name="unverified feed -> 403")
call("POST", "/api/posts", token=A, body={"content": "blocked"}, expect=(403,),
     name="unverified create post -> 403")

admin_verify(ADMIN, id_a)
admin_verify(ADMIN, id_b)
admin_verify(ADMIN, id_c)

call("GET", "/api/posts/feed", token=A, expect=(200,), name="verified feed -> 200")
call("GET", "/api/admin/stats", token=A, expect=(403,), name="student hits admin -> 403")
call("GET", "/api/admin/students?status=PENDING", token=ADMIN, expect=(200,), name="admin students -> 200")

# ---------------------------------------------------------------- profile
_, profile_a = call("PUT", "/api/profile/me", token=A, body={
    "fullName": f"Audit A {SUFFIX}",
    "bio": "Audit bio",
    "interests": "Testing, security",
    "achievements": "Audit award",
    "university": "Audit University",
    "department": "Computer Science",
    "semester": 3,
    "githubUrl": "https://github.com/audit",
}, name="update own profile")
call("PUT", "/api/profile/me", token=A, body={"fullName": "A", "githubUrl": "javascript:alert(1)"},
     expect=(400,), name="unsafe profile link -> 400")
call("PUT", "/api/profile/me", token=A,
     body={"fullName": f"Audit A {SUFFIX}", "university": "Another University"},
     expect=(400,), name="verified user cannot switch university -> 400")

_, view_a_by_b = call("GET", f"/api/profiles/{id_a}", token=B, name="B views A profile")
if view_a_by_b:
    ok = view_a_by_b.get("email") is None
    print(f"  note: email hidden from other student: {ok}")
    if not ok:
        failures.append(("profile.email leak", 200, view_a_by_b.get("email")))
        results.append(("other profile hides email", "FAIL", "email returned"))

# ---------------------------------------------------------------- skills
skill = f"AuditSkill{SUFFIX[-5:]}"
wanted = f"AuditWant{SUFFIX[-5:]}"
_, skills_a = call("POST", "/api/profile/skills", token=A, body={"name": skill, "type": "TEACH"},
                   name="add teaching skill")
teach_id = next((s["id"] for s in (skills_a or {}).get("teachSkills", []) if s["name"] == skill), None)
_, skills_b = call("POST", "/api/profile/skills", token=B, body={"name": skill, "type": "LEARN"},
                   name="B adds learning skill")
call("POST", "/api/profile/skills", token=A, body={"name": skill, "type": "TEACH"},
     expect=(409,), name="duplicate skill -> 409")
call("POST", "/api/profile/skills", token=A, body={"name": wanted, "type": "LEARN"},
     name="A adds learning skill")
_, skills_a = call("GET", "/api/profile/me", token=A, name="reload A profile")
learn_id = next((s["id"] for s in (skills_a or {}).get("learnSkills", []) if s["name"] == wanted), None)
call("DELETE", f"/api/profile/skills?skillId={learn_id}&type=LEARN", token=A,
     name="remove learning skill")
call("POST", "/api/profile/skills", token=A, body={"name": wanted, "type": "LEARN"},
     name="re-add learning skill")

# ---------------------------------------------------------------- posts
_, public_post = call("POST", "/api/posts", token=A,
                      body={"content": f"Audit public post {SUFFIX}", "visibility": "PUBLIC"},
                      expect=(201,), name="create public post")
public_id = (public_post or {}).get("id")
call("PUT", f"/api/posts/{public_id}", token=B, body={"content": "hacked", "visibility": "PUBLIC"},
     expect=(403,), name="B edits A post -> 403")
call("PUT", f"/api/posts/{public_id}", token=A, body={"content": f"Audit public post edited {SUFFIX}",
                                                       "visibility": "PUBLIC"}, name="A edits own post")
_, like = call("POST", f"/api/posts/{public_id}/like", token=B, name="B likes post")
call("POST", f"/api/posts/{public_id}/like", token=B, name="B unlikes post")
_, comment = call("POST", f"/api/posts/{public_id}/comments", token=B, body={"content": "Audit comment"},
                  expect=(201,), name="B comments")
comment_id = (comment or {}).get("id")
call("PUT", f"/api/posts/comments/{comment_id}", token=A, body={"content": "edited by owner of post"},
     expect=(403,), name="A edits B comment -> 403")
call("PUT", f"/api/posts/comments/{comment_id}", token=B, body={"content": "edited comment"},
     name="B edits own comment")
call("DELETE", f"/api/posts/comments/{comment_id}", token=A, expect=(204,),
     name="A deletes comment on own post")
call("DELETE", f"/api/posts/{public_id}", token=B, expect=(403,), name="B deletes A post -> 403")
_, shared = call("POST", "/api/posts", token=B,
                body={"content": f"Audit share {SUFFIX}", "visibility": "PUBLIC",
                      "sharedPostId": public_id}, expect=(201,), name="B shares A post")
shared_id = (shared or {}).get("id")
if shared:
    ok = (shared.get("sharedPost") or {}).get("id") == public_id
    results.append(("shared post keeps original", "PASS" if ok else "FAIL", str(ok)))
    if not ok:
        failures.append(("share post", 200, "sharedPost missing"))
call("DELETE", f"/api/posts/{shared_id}", token=B, expect=(204,), name="B deletes own share")

_, private_post = call("POST", "/api/posts", token=A,
                       body={"content": f"Audit private post {SUFFIX}", "visibility": "PRIVATE"},
                       expect=(201,), name="create private post")
private_id = (private_post or {}).get("id")
call("GET", f"/api/posts/{private_id}", token=B, expect=(403,), name="B reads private post -> 403")
call("GET", f"/api/posts/{private_id}", token=A, name="owner reads private post")
call("POST", f"/api/posts/{private_id}/comments", token=B, body={"content": "should fail"},
     expect=(403,), name="B comments on private post -> 403")
call("POST", f"/api/posts/{private_id}/save", token=B, expect=(403,), name="B saves private post -> 403")
call("POST", f"/api/posts/{private_id}/save", token=A, expect=(204,), name="A saves own private post")
_, saved = call("GET", "/api/posts/saved", token=A, name="A saved posts")
if saved is not None:
    ok = any(item and item.get("id") == private_id for item in saved.get("content", []))
    results.append(("saved list contains post", "PASS" if ok else "FAIL", str(ok)))
    if not ok:
        failures.append(("saved list", 200, "post missing"))

_, connections_post = call("POST", "/api/posts", token=A,
                           body={"content": f"Audit connections post {SUFFIX}", "visibility": "CONNECTIONS_ONLY"},
                           expect=(201,), name="create connections-only post")
connections_id = (connections_post or {}).get("id")
call("GET", f"/api/posts/{connections_id}", token=B, expect=(403,), name="outsider reads connections post -> 403")

_, author_posts = call("GET", f"/api/posts/user/{id_a}?page=0&size=10", token=B, name="B loads A public profile posts")
if author_posts is not None:
    nulls = sum(1 for item in author_posts.get("content", []) if item is None)
    results.append(("profile posts contain no null entries", "PASS" if nulls == 0 else "FAIL", f"{nulls} null entries"))
    if nulls:
        failures.append(("profile posts nulls", 200, f"{nulls} null entries"))

_, search_posts = call("GET", f"/api/search/posts?q=Audit%20private%20post%20{SUFFIX}", token=B,
                       name="B searches private post")
if search_posts is not None:
    visible = [p for p in search_posts.get("content", []) if p]
    ok = all(p.get("visibility") == "PUBLIC" for p in visible)
    results.append(("post search hides private posts", "PASS" if ok else "FAIL", str(len(visible))))
    if not ok:
        failures.append(("post search privacy", 200, "private post returned"))

# ---------------------------------------------------------------- network
_, req_b_a = call("POST", f"/api/network/requests/{id_a}", token=B, expect=(201,), name="B requests A")
req_id = (req_b_a or {}).get("id")
call("POST", f"/api/network/requests/{id_a}", token=B, expect=(409,), name="duplicate request -> 409")
call("POST", f"/api/network/requests/{req_id}/accept", token=C, expect=(403,),
     name="C accepts B request -> 403")
call("POST", f"/api/network/requests/{req_id}/accept", token=A, name="A accepts B")
call("GET", f"/api/posts/{connections_id}", token=B, name="connection can read connections post")
call("POST", f"/api/posts/{connections_id}/save", token=B, expect=(204,),
     name="B saves connections post while connected")
call("GET", "/api/network", token=A, name="network overview")
call("DELETE", f"/api/network/connections/{req_id}", token=B, expect=(204,),
     name="B removes connection")
_, saved_b = call("GET", "/api/posts/saved", token=B, name="B saved posts after disconnect")
if saved_b is not None:
    ids = [p.get("id") for p in saved_b.get("content", []) if p]
    ok = connections_id not in ids
    results.append(("saved posts hide revoked connections posts", "PASS" if ok else "FAIL", str(ids)))
    if not ok:
        failures.append(("saved posts privacy", 200, "revoked CONNECTIONS_ONLY post still listed"))
call("DELETE", f"/api/network/connections/{req_id}", token=C, expect=(403, 404),
     name="C removes another user's connection -> 403/404")

_, req_c_b = call("POST", f"/api/network/requests/{id_b}", token=C, expect=(201,), name="C requests B")
reject_id = (req_c_b or {}).get("id")
call("POST", f"/api/network/requests/{reject_id}/accept", token=A, expect=(403, 404),
     name="A accepts C/B request -> 403/404")
call("POST", f"/api/network/requests/{reject_id}/reject", token=B, name="B rejects C request")

_, req_c_a = call("POST", f"/api/network/requests/{id_a}", token=C, expect=(201,), name="C requests A")
req_c = (req_c_a or {}).get("id")
call("DELETE", f"/api/network/requests/{req_c}", token=A, expect=(403,),
     name="A cancels C request -> 403")
call("DELETE", f"/api/network/requests/{req_c}", token=C, expect=(204,), name="C cancels own request")
call("POST", f"/api/network/follow/{id_a}", token=B, expect=(204,), name="B follows A")
_, feed_b = call("GET", "/api/posts/feed?page=0&size=50", token=B, name="B feed while following A")
if feed_b is not None:
    ids = [p.get("id") for p in feed_b.get("content", []) if p]
    ok = connections_id not in ids
    results.append(("feed hides followed A's connections-only post", "PASS" if ok else "FAIL", str(ok)))
    if not ok:
        failures.append(("feed privacy", 200, "CONNECTIONS_ONLY post of a followed user leaked"))
_, network = call("GET", "/api/network", token=B, name="network overview with follow")
if network is not None:
    ok = any(card.get("id") == id_a for card in network.get("following", []))
    results.append(("following list shows A", "PASS" if ok else "FAIL", str(ok)))
    if not ok:
        failures.append(("following list", 200, "A missing"))
call("DELETE", f"/api/network/follow/{id_a}", token=B, expect=(204,), name="B unfollows A")
call("POST", f"/api/network/follow/{id_b}", token=A, expect=(204,), name="A follows B")
call("DELETE", f"/api/network/follow/{id_b}", token=A, expect=(204,), name="A unfollows B")

# ---------------------------------------------------------------- search
_, found = call("GET", f"/api/search/students?q={skill}", token=B, name="search students by skill")
if found is not None:
    ok = any(card.get("id") == id_a for card in found.get("content", []))
    results.append(("skill search finds A", "PASS" if ok else "FAIL", str(ok)))
_, filtered = call("GET", "/api/search/students?university=Audit%20University&department=Computer%20Science",
                   token=B, name="filter students by university")
call("GET", "/api/search/communities?q=Java", token=B, name="search communities")
call("GET", "/api/search/projects?q=Audit", token=B, name="search projects")
_, skill_catalogue = call("GET", f"/api/skills?q={skill}", token=A, name="skill catalogue search")
if skill_catalogue is not None:
    ok = any(item.get("id") == teach_id for item in skill_catalogue)
    results.append(("skill catalogue returns new skill", "PASS" if ok else "FAIL", str(ok)))
    if not ok:
        failures.append(("skill catalogue", 200, "new skill missing"))

# ---------------------------------------------------------------- exchange
_, exchange = call("POST", "/api/exchanges", token=A,
                   body={"recipientId": id_b, "teachSkillId": teach_id, "learnSkillId": learn_id,
                         "message": "Audit exchange"},
                   expect=(201,), name="A sends exchange")
exchange_id = (exchange or {}).get("id")
call("PATCH", f"/api/exchanges/{exchange_id}/status", token=A, body={"status": "ACCEPTED"},
     expect=(403,), name="requester cannot accept -> 403")
call("PATCH", f"/api/exchanges/{exchange_id}/status", token=B, body={"status": "ACCEPTED"},
     name="B accepts exchange")
call("PATCH", f"/api/exchanges/{exchange_id}/status", token=C, body={"status": "COMPLETED"},
     expect=(403,), name="C completes exchange -> 403")
call("PATCH", f"/api/exchanges/{exchange_id}/status", token=A, body={"status": "COMPLETED"},
     name="A completes exchange")
call("POST", f"/api/exchanges/{exchange_id}/review", token=B, body={"rating": 5, "comment": "Great"},
     name="B reviews exchange")
_, overview = call("GET", "/api/exchanges", token=A, name="exchange overview")

# ---------------------------------------------------------------- community
community_name = f"Audit Community {SUFFIX}"
_, community = call("POST", "/api/communities", token=A,
                    body={"name": community_name, "description": "Community made by the audit script.",
                          "category": "Testing"}, expect=(201,), name="A creates community")
community_id = (community or {}).get("id")
call("POST", "/api/communities", token=A,
     body={"name": community_name, "description": "Duplicate community name.", "category": "Testing"},
     expect=(409,), name="duplicate community name -> 409")
call("POST", f"/api/communities/{community_id}/join", token=B, name="B joins community")
call("POST", f"/api/communities/{community_id}/posts", token=C, body={"content": "outsider"},
     expect=(403,), name="C posts without joining -> 403")
_, discussion = call("POST", f"/api/communities/{community_id}/posts", token=B,
                     body={"content": "Audit discussion"}, expect=(201,), name="B posts discussion")
discussion_id = (discussion or {}).get("id")
call("DELETE", f"/api/communities/posts/{discussion_id}", token=C, expect=(403,),
     name="C deletes discussion -> 403")
call("DELETE", f"/api/communities/posts/{discussion_id}", token=B, expect=(204,),
     name="B deletes own discussion")
call("POST", f"/api/communities/{community_id}/join", token=A, name="A joins own community (no-op)")
call("DELETE", f"/api/communities/{community_id}/join", token=A, expect=(400,),
     name="owner leaves last -> 400")
call("DELETE", f"/api/communities/{community_id}/join", token=B, name="B leaves community")
call("GET", f"/api/communities/{community_id}", token=B, name="B views community detail")
call("DELETE", f"/api/communities/{community_id}", token=C, expect=(403,),
     name="C deletes community -> 403")
call("DELETE", f"/api/communities/{community_id}", token=A, expect=(204,),
     name="owner deletes community")

# ---------------------------------------------------------------- project
_, project = call("POST", "/api/projects", token=A,
                  body={"title": f"Audit Project {SUFFIX}", "description": "A project created by the audit script.",
                        "teamSize": 3, "deadline": "2030-12-31", "requiredSkills": [skill]},
                  expect=(201,), name="A creates project")
project_id = (project or {}).get("id")
call("GET", f"/api/projects/{project_id}", token=B, name="B views project")
_, application = call("POST", f"/api/projects/{project_id}/apply", token=B,
                      body={"message": "I can help"}, expect=(201,), name="B applies to project")
application_id = (application or {}).get("id")
call("POST", f"/api/projects/{project_id}/apply", token=B, body={"message": "again"},
     expect=(409,), name="duplicate project application -> 409")
call("POST", f"/api/projects/{project_id}/applications/{application_id}/accept", token=C,
     expect=(403,), name="C accepts application -> 403")
call("POST", f"/api/projects/{project_id}/applications/{application_id}/accept", token=A,
     name="A accepts B application")
_, application_c = call("POST", f"/api/projects/{project_id}/apply", token=C,
                        body={"message": "C wants to join"}, expect=(201,), name="C applies to project")
application_c_id = (application_c or {}).get("id")
call("POST", f"/api/projects/{project_id}/applications/{application_c_id}/reject", token=A,
     name="A rejects C application")
_, detail_c = call("GET", f"/api/projects/{project_id}", token=C, name="C project detail")
if detail_c is not None:
    ok = detail_c.get("myApplicationStatus") == "REJECTED"
    results.append(("rejected application status shown", "PASS" if ok else "FAIL", str(ok)))
_, detail = call("GET", f"/api/projects/{project_id}", token=A, name="owner project detail")
if detail is not None:
    ok = any(m.get("user", {}).get("id") == id_b for m in detail.get("members", []))
    results.append(("project member added", "PASS" if ok else "FAIL", str(ok)))
    if not ok:
        failures.append(("project membership", 200, "B missing"))
_, detail_b = call("GET", f"/api/projects/{project_id}", token=B, name="member project detail")
if detail_b is not None:
    ok = detail_b.get("memberViewer") is True and detail_b.get("applications") == []
    results.append(("member sees member view, not applications", "PASS" if ok else "FAIL", str(ok)))
call("PATCH", f"/api/projects/{project_id}/status", token=B, body={"status": "COMPLETED"},
     expect=(403,), name="B changes project status -> 403")
call("PATCH", f"/api/projects/{project_id}/status", token=A, body={"status": "IN_PROGRESS"},
     name="A changes project status")
call("DELETE", f"/api/projects/{project_id}", token=B, expect=(403,),
     name="B deletes project -> 403")
call("DELETE", f"/api/projects/{project_id}", token=A, expect=(204,),
     name="A deletes own project")

# ---------------------------------------------------------------- messaging
_, conversation = call("POST", "/api/messages/conversations", token=A, body={"userId": id_b},
                       expect=(201,), name="A starts conversation")
conversation_id = (conversation or {}).get("id")
call("POST", f"/api/messages/conversations/{conversation_id}/messages", token=A,
     body={"content": "Hello from audit"}, expect=(201,), name="A sends message")
call("GET", f"/api/messages/conversations/{conversation_id}", token=C, expect=(403,),
     name="C reads A/B conversation -> 403")
call("POST", f"/api/messages/conversations/{conversation_id}/messages", token=C,
     body={"content": "intruder"}, expect=(403,), name="C sends into A/B conversation -> 403")
_, thread = call("GET", f"/api/messages/conversations/{conversation_id}", token=B, name="B reads thread")
if thread is not None:
    ok = any(m.get("content") == "Hello from audit" for m in thread.get("messages", []))
    results.append(("B sees message history", "PASS" if ok else "FAIL", str(ok)))
    if not ok:
        failures.append(("message history", 200, "missing"))
call("POST", f"/api/messages/conversations/{conversation_id}/messages", token=B,
     body={"content": "Reply from audit"}, expect=(201,), name="B replies")
_, unread = call("GET", "/api/messages/unread-count", token=A, name="A unread message count")
call("POST", f"/api/messages/conversations/{conversation_id}/read", token=A, name="A marks thread read")
call("GET", "/api/messages/conversations", token=A, name="A conversation list")

# ---------------------------------------------------------------- notifications
_, notifications_b = call("GET", "/api/notifications?page=0&size=20", token=B, name="B notifications")
items = (notifications_b or {}).get("items", [])
if items:
    first = items[0]["id"]
    call("POST", f"/api/notifications/{first}/read", token=A, expect=(403,),
         name="A marks B notification read -> 403")
    call("POST", f"/api/notifications/{first}/read", token=B, name="B marks own notification read")
call("POST", "/api/notifications/read-all", token=B, name="B marks all read")
_, unread_n = call("GET", "/api/notifications/unread-count", token=B, name="B unread notifications")
if unread_n is not None:
    ok = unread_n.get("count") == 0
    results.append(("unread count zero after read-all", "PASS" if ok else "FAIL", str(unread_n.get("count"))))
    if not ok:
        failures.append(("unread count", 200, str(unread_n.get("count"))))

# ---------------------------------------------------------------- reports + admin
_, report_post = call("POST", "/api/posts", token=A,
                      body={"content": f"Audit reportable post {SUFFIX}", "visibility": "PUBLIC"},
                      expect=(201,), name="create post to report")
report_post_id = (report_post or {}).get("id")
call("POST", "/api/reports", token=B,
     body={"targetType": "POST", "targetId": report_post_id, "reason": "Audit report reason"},
     expect=(201,), name="B reports post")
_, reports = call("GET", "/api/admin/reports?status=OPEN", token=ADMIN, name="admin lists reports")
if reports is not None and reports.get("content"):
    report_id = reports["content"][0]["id"]
    call("PATCH", f"/api/admin/reports/{report_id}", token=ADMIN, body={"status": "RESOLVED"},
         name="admin resolves report")

call("PATCH", f"/api/admin/students/{id_c}/status", token=ADMIN, body={"status": "REJECTED"},
     expect=(400,), name="reject without reason -> 400")
admin_verify(ADMIN, id_c, "REJECTED", "Audit rejection")
call("GET", "/api/posts/feed", token=C, expect=(403,), name="rejected user feed -> 403")
admin_verify(ADMIN, id_c, "SUSPENDED", "Audit suspension")
_, suspended_login = call("POST", "/api/auth/login", body={"email": email_c, "password": PASSWORD},
                          expect=(403,), name="suspended login -> 403")
admin_verify(ADMIN, id_c, "VERIFIED")
_, resumed = call("POST", "/api/auth/login", body={"email": email_c, "password": PASSWORD},
                  name="restored login")

call("PATCH", f"/api/admin/students/{id_b}/status", token=ADMIN, body={"status": "SUSPENDED"},
     name="admin suspends B")
call("GET", "/api/posts/feed", token=B, expect=(401,), name="suspended token -> 401")
admin_verify(ADMIN, id_b, "VERIFIED")
_, b_again = call("POST", "/api/auth/login", body={"email": email_b, "password": PASSWORD},
                  name="B logs in after restore")

# ---------------------------------------------------------------- upload
png = bytes.fromhex(
    "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489"
    "0000000a49444154789c6300010000050001030d0a2db40000000049454e44ae426082"
)
_, upload = call("POST", "/api/files/upload", token=A, files=("audit.png", "image/png", png),
                 name="upload PNG")
url = (upload or {}).get("url")
if url:
    status, _ = call("GET", url, expect=(200,), name="serve uploaded file without token")
    _, with_image = call("POST", "/api/posts", token=A,
                         body={"content": f"Audit image post {SUFFIX}", "visibility": "PUBLIC",
                               "images": [url]}, expect=(201,), name="create post with image")
    call("PUT", "/api/profile/me", token=A,
         body={"fullName": f"Audit A {SUFFIX}", "university": "Audit University",
               "profilePicture": url, "coverImage": url}, name="set profile picture and cover")
    _, me_a = call("GET", "/api/profile/me", token=A, name="reload profile images")
    if me_a is not None:
        ok = me_a.get("profilePicture") == url and me_a.get("coverImage") == url
        results.append(("profile images saved", "PASS" if ok else "FAIL", str(ok)))
    if with_image:
        call("DELETE", f"/api/posts/{with_image['id']}", token=A, expect=(204,),
             name="delete image post")
    call("POST", "/api/files/upload", token=A, files=("audit.txt", "text/plain", b"not an image"),
         expect=(400,), name="reject text upload -> 400")
    call("POST", "/api/files/upload", token=A,
         files=("fake.png", "image/png", b"not really a png file at all"),
         expect=(400,), name="reject fake PNG content -> 400")

# ---------------------------------------------------------------- password reset
_, forgot = call("POST", "/api/auth/forgot-password", body={"email": email_a},
                 name="forgot password")
reset_token = (forgot or {}).get("resetToken")
if reset_token:
    call("POST", "/api/auth/reset-password",
         body={"token": reset_token, "password": NEW_PASSWORD, "confirmPassword": NEW_PASSWORD},
         name="reset password")
    call("POST", "/api/auth/login", body={"email": email_a, "password": PASSWORD},
         expect=(401,), name="old password rejected -> 401")
    call("POST", "/api/auth/login", body={"email": email_a, "password": NEW_PASSWORD},
         name="login with new password")
    call("POST", "/api/auth/reset-password",
         body={"token": reset_token, "password": NEW_PASSWORD, "confirmPassword": NEW_PASSWORD},
         expect=(400,), name="reset token reuse -> 400")

print("\n--- RESULTS ---")
for name, status, detail in results:
    if status != "PASS":
        print(f"[{status}] {name}: {detail}")
passed = sum(1 for _, status, _ in results if status == "PASS")
print(f"\n{passed}/{len(results)} checks passed")
if failures:
    print("\nFailures:")
    for name, status, detail in failures:
        print(f" - {name}: {status} {detail}")
    sys.exit(1)
print("All audit checks passed.")
