---
name: backend-security-phase3
description: Applies backend auth and Role-Based Access Control (RBAC) for this project: short-lived JWTs, bcrypt, requireAuth, requireRole, ownership checks, and privilege-escalation guards. Use when implementing or reviewing login, protected routes, or permissions in this project.
---

### Backend Web Security (Database APIs)

Apply these measures in logic that performs login and authorisation in this project.

### Implementation checklist:

1. Hash passwords, never store or return the plain text password

2. Validate user input at login (email format, password rules etc)

3. Generic error messages for invalid credentials

4. Use short-lives Json Web Tokens to keep logged in sessions active

5. No hardcoded secrets, only in .env file

6. Tighter rate-limiting on the login endpoint

7. Protect every route that requires login

8. Restrict routes by role

9. Scope list queries to the logged-in user (from token)

10. Verify ownership on every single-resource route

11. Whitelist exactly which fields are allowed per role