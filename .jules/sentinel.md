# Sentinel's Journal

## 2025-02-18 - Leaked Supabase Service Role Key
**Vulnerability:** Found a hardcoded `SUPABASE_SERVICE_ROLE_KEY` in `.env.example`. This key bypasses Row Level Security (RLS) and grants full administrative access to the database.
**Learning:** Developers often treat `.env.example` as a safe place for "default" values, but putting real secrets there (even if intended for dev) leaks them to anyone with repo access.
**Prevention:** Never put real secrets in `.env.example`. Use placeholders like `your-secret-here`. Add pre-commit hooks or CI checks to scan for high-entropy strings or known key formats in non-ignored files.

## 2025-02-24 - Unvalidated API Input in Autosave
**Vulnerability:** The `onboarding-autosave` API route relied on `JSON.parse` and type assertions without runtime validation. While not exploitable for SQLi (due to Supabase/Postgres typing), it allowed malformed payloads to crash the server (500) and leaked stack traces.
**Learning:** Frontend-driven validation (strict) conflicts with "save as draft" requirements (permissive). A single shared schema often fails one use case.
**Prevention:** Create separate Zod schemas: one for frontend form validation (strict rules) and one for backend API validation (structural integrity but permissive on values, e.g., allowing empty strings) to ensure "drafts" can be saved safely without crashing.

## 2026-01-19 - Missing Security Headers in Middleware
**Vulnerability:** The application lacked standard security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`), leaving it vulnerable to Clickjacking and MIME sniffing.
**Learning:** In Next.js App Router, `middleware.ts` is the most effective enforcement point for global security headers, as it intercepts all requests including API routes and static assets, unlike per-page layouts.
**Prevention:** Implement a helper function in `middleware.ts` to wrap all `NextResponse` returns (redirects, rewrites, and next()) with security headers.

## 2026-05-21 - API Input Vulnerabilities (Autosave & Drafts)
**Vulnerability:** Multiple input validation gaps in draft/autosave endpoints:
1. Unlimited string inputs without `.max()` constraints - DoS via memory exhaustion
2. Missing rate limiting on high-frequency endpoints - Authenticated DoS susceptibility

**Learning:** Even authenticated endpoints need protection against abuse. Draft schemas must be permissive (allowing empty/partial data) but enforce upper bounds.

**Prevention:**
- Always chain `.max()` to `z.string()` in API schemas (generous limits: 100-5000 chars)
- Enforce rate limiting on all API routes using existing `src/lib/rateLimit.ts` infrastructure

## 2026-05-25 - Security Header Precedence (Middleware vs Config)
**Vulnerability:** Critical security headers (like `Permissions-Policy`) defined in `next.config.mjs` were being overridden and effectively removed by `middleware.ts` for matched routes because the middleware was setting its own set of headers without merging.
**Learning:** Next.js Middleware responses (when returning `NextResponse.next()` or redirects) completely replace headers set in `next.config.mjs` for the same keys. Defense-in-depth requires explicit parity or merging strategies in middleware.
**Prevention:** When using middleware for security headers, treat it as the single source of truth for those headers on matched routes. Explicitly define all required policies (Permissions-Policy, CSP, HSTS) in `middleware.ts`.

## 2026-02-09 - Race Condition in Rate Limiting
**Vulnerability:** A race condition was identified in the `checkRateLimit` function where `kv.get` and `kv.set` were used non-atomically. This allowed concurrent requests to bypass the rate limit counter.
**Learning:** When using key-value stores like Redis/Vercel KV for counters, always use atomic operations (`incr`) instead of read-modify-write patterns.
**Prevention:** Use `kv.incr` for counters and handle expiration atomically or immediately after creation. Ensure unit tests mock the KV store to simulate concurrent behavior or verify atomic calls.

<<<<<<< HEAD
## 2026-06-25 - DoS via Unbounded Array in Zod Schemas
**Vulnerability:** The API schema for hotel drafts allowed an unbounded array of strings (`dogSizes`) and a URL field (`coverImageUrl`) susceptible to XSS (`javascript:`), which could be exploited for Denial of Service (DoS) and Stored XSS respectively.
**Learning:** Zod's `z.array()` defaults to no length limit, and `z.string().url()` allows unsafe protocols like `javascript:`.
**Prevention:** Always add `.max()` to `z.array()` schemas. Use `.refine()` or regex to enforce `http` or `https` protocols for URL fields to prevent XSS.

## 2026-06-01 - Unbounded Date Range DoS
**Vulnerability:** The reservation validation logic included a `buildNightRange` function that iterated day-by-day from `checkInDate` to `checkOutDate`. Without an upper bound on the reservation duration, an attacker could submit a reservation spanning thousands of years, causing a Denial of Service via CPU/Memory exhaustion.
**Learning:** Logic that iterates over user-controlled ranges (like dates or numbers) must always have strict upper bounds enforced at the schema level before reaching the business logic.
**Prevention:** Use Zod refinements to enforce maximum duration (e.g., 90 days) on date ranges: `differenceInCalendarDays(end, start) <= MAX`.

## 2026-05-26 - XSS Risk via Zod URL Validation
**Vulnerability:** The `z.string().url()` validator in Zod accepts `javascript:` protocol URLs (e.g., `javascript:alert(1)`), which can lead to Cross-Site Scripting (XSS) if the URL is rendered in an `href` or `src` attribute.
**Learning:** Standard URL validation often focuses on RFC compliance where `javascript:` is a valid scheme, rather than security context.
**Prevention:** Always combine `.url()` with `.refine()` to explicitly whitelist safe protocols (e.g., `http:`, `https:`) for any user-provided URL fields.

## 2026-07-20 - Unbounded String Input DoS in Server Actions
**Vulnerability:** The `notes` and `fullName` fields in `CreateClientSchema`, `UpdateClientSchema`, `AddPetSchema`, and `UpdatePetSchema` lacked `.max()` constraints. This allowed attackers to submit extremely large strings, leading to memory exhaustion and Denial of Service (DoS) when parsed and processed by the server.
**Learning:** Zod string validators default to no maximum length. Even in protected routes, large inputs can exhaust server resources before reaching database limits.
**Prevention:** Always enforce `.max()` on `z.string()` in API endpoints and Next.js server actions, even for optional fields like notes. Use generous limits (e.g., 1000 or 5000 characters) to prevent abuse without restricting valid use cases.
## 2025-02-27 - Hardened getSafeRedirectPath against Open Redirect
**Vulnerability:** Open redirect possible using protocol-relative URLs (`//evil.com`, `\\evil.com`) and parser normalization bypasses (`/\evil.com`) in `getSafeRedirectPath`.
**Learning:** Checking `^https?://` and relying on the `URL` constructor's `pathname` is insufficient as `/\evil.com` gets parsed to a pathname of `/evil.com`, but when used in a redirect, `//evil.com` bypasses validation.
**Prevention:** Explicitly block strings starting with two or more slashes/backslashes (`^[/\\]{2,}`) and collapse consecutive slashes in the final pathname (`.replace(/\/+/g, "/")`) to prevent URL smuggling.

## 2026-06-25 - ReDoS via Unbounded Date String Regex
**Vulnerability:** The `isoDateSchema` in `src/lib/reservations/reservationSchemas.ts` used a regular expression (`/^\d{4}-\d{2}-\d{2}$/`) without a prior `.max()` length constraint. This made the application vulnerable to Regular Expression Denial of Service (ReDoS) if an attacker submitted an excessively long string to server actions using this schema.
**Learning:** Always apply `.max()` constraints *before* `.regex()` validation in Zod schemas to fail fast on oversized inputs and protect the regex engine.
**Prevention:** Chained `.max(10, "Data inválida")` before `.regex()` in `isoDateSchema`.

## 2026-06-25 - Password Schema DoS Risk
**Vulnerability:** The `password` fields in `src/views/auth/Signup.tsx` and `src/views/auth/ResetPassword.tsx` lacked a `.max()` length constraint. While Supabase Auth handles arbitrary long strings safely, passing unbounded strings through Zod regex validations poses a memory exhaustion and ReDoS risk.
**Learning:** Even if the backend handles long passwords gracefully, frontend/BFF schemas must bound input sizes. A limit of 72 characters aligns perfectly with standard bcrypt maximum byte limits.
**Prevention:** Added `.max(72, "Senha muito longa")` to password and confirmPassword fields in authentication forms.

## 2024-05-27 - Restrict Client-Side Error Logging
**Vulnerability:** Raw error objects (which can contain stack traces, API response details, or sensitive metadata) were being logged indiscriminately via `console.error` in the `app/error.tsx` client component. This exposes internal application state and potential PII to any user inspecting the browser console in production.
**Learning:** Next.js `app/error.tsx` boundaries intercept unhandled exceptions and render on the client. Native `console.error` calls within these boundaries persist in production builds unless explicitly guarded or removed. Next.js provides a secure `error.digest` hash that acts as a safe reference to server-side logs without leaking the underlying error payload.
**Prevention:** Always wrap `console.error` statements in client components with `if (process.env.NODE_ENV !== "production")`. When integrating error reporting telemetry (e.g., PostHog/Analytics), send only the safe `error.digest` property from the error object in production environments rather than the full error instance.

## 2026-06-25 - Unbounded Zod Array Constraints
**Vulnerability:** Found `z.array()` structures without maximum length bounds in API schemas, leading to potential Denial of Service (DoS) attacks via memory exhaustion.
**Learning:** Just like `z.string()`, `z.array()` defaults to unbounded limits.
**Prevention:** Always append `.max()` to Zod array schemas.

## 2024-05-27 - Restrict Client-Side Error Logging (Extended)
**Vulnerability:** Raw error objects (which can contain stack traces, API response details, or sensitive metadata) were being logged indiscriminately via `console.error` in client components, such as `app/error.tsx` (caught earlier) and newly found in `TutorCombobox.tsx`, `Onboarding.tsx`, `Login.tsx`, `Signup.tsx`, `ForgotPassword.tsx`, `ResetPassword.tsx`, and `NotFoundPage.tsx`. This exposes internal application state and potential PII to any user inspecting the browser console in production.
**Learning:** React client components (files marked with `"use client"`) execute in the browser. Native `console.error` calls within these components persist in production builds unless explicitly guarded.
**Prevention:** Always wrap `console.error` statements in client components with `if (process.env.NODE_ENV !== "production")`.

## 2026-06-25 - Information Exposure via Server Action Error Responses
**Vulnerability:** Server Actions in `src/domains/clients/actions.ts` were returning raw `error.message` strings directly to the frontend when catching exceptions. This could inadvertently expose sensitive backend information, such as database query structures, internal paths, or unhandled system errors, violating the "Fail Securely" principle.
**Learning:** Returning `error instanceof Error ? error.message : "Fallback"` in backend code meant for client consumption is dangerous because standard `Error` objects might contain technical details that should not be exposed externally.
**Prevention:** Always log the raw error on the server side (e.g., using `console.error` or a logging framework) for observability, but return generic, safe error strings to the client (e.g., `"Erro interno ao criar cliente"`).
