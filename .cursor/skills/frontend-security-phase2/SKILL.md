---
name: frontend-security-phase2
description: Applies frontend security for user input via WHATWG text handling, Lit HTML escaping, and safe HTML input attributes. Use when implementing or reviewing frontend forms and user input in this project.
---

# Frontend Web Security (Database APIs)
Apply these measures in logic that performs CRUD operations on MongoDB data in this project.

# Implementation checklist:

1. Processing user input as text, according to Web Hypertext Application Technology Working Group (WHATWG) standards. TextContent or input sanitization methods are used; in our case, the Lit framework automatically escapes HTML, transforming any input into text, for example: < becomes &lt;, > becomes &gt;, & becomes &amp; etc., so that an attacker's input <script>"malicious_code"</script> is processed as &lt;script&gt;&quot;malicious_code&quot;&lt;/script&gt;

2. HTML attributes specific to edit fields (e.g. <input required maxlength="200" type="email" name="email"> for the email field)
