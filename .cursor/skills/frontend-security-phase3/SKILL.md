---
name: frontend-security-phase3
description: Applies frontend authentication and role-based UI for this Lit app—short-lived JWT kept in memory (no localStorage or cookies), authorization on fetch, password field attributes, logout clears token, redirect on 401, and role-based nav/route guards for UX only. Use when implementing or reviewing login, auth modules, or permissions-based UI in this project.
---

# Frontend Web Security (Database APIs)

Apply these measures in logic that performs CRUD operations on MongoDB data in this project.

# Implementation checklist:

1. Keep the access token in memory and send it on every request

2. Clear token on logout

3. Never log tokens anywhere where a user could see them (console, network response)

4. HTML attributes on login form

5. Show UI elements only allowed per role

6. Redirect blocked routes if no permission is granted
