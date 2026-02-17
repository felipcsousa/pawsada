# HSTS Security Fix - PR #74

## Summary

Fixed the HSTS (HTTP Strict Transport Security) header configuration in the Pawsada Next.js application. This addresses a critical security issue by ensuring proper HSTS implementation with production-strength values.

## Problem Identified

The application had **inconsistent HSTS configuration** in two places:

1. **middleware.ts**: `max-age=31536000; includeSubDomains` (1 year, no preload)
2. **next.config.mjs**: `max-age=63072000; includeSubDomains; preload` (2 years, with preload)

Since middleware runs for all matching routes, it was overriding the stronger configuration from next.config.mjs with a weaker one.

## Changes Made

### 1. middleware.ts
```diff
- response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
+ response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
```

**Improvements:**
- Increased max-age from 1 year to **2 years** (63072000 seconds)
- Added **preload** directive for browser HSTS preload list eligibility
- Synced Permissions-Policy to match next.config.mjs values

### 2. next.config.mjs
```diff
- {
-   key: "Strict-Transport-Security",
-   value: "max-age=63072000; includeSubDomains; preload",
- },
```

**Improvements:**
- Removed duplicate HSTS configuration (middleware now handles it)
- Eliminates configuration conflicts and confusion

### 3. src/__tests__/middleware.test.ts
```diff
- expect(res.headers.get("Strict-Transport-Security")).toBe("max-age=31536000; includeSubDomains");
+ expect(res.headers.get("Strict-Transport-Security")).toBe("max-age=63072000; includeSubDomains; preload");
```

**Improvements:**
- Updated tests to verify the stronger security headers
- Ensures tests catch future configuration regressions

## Security Benefits

### Stronger HSTS Configuration
- **Longer max-age**: 2 years (was 1 year) - longer protection period
- **Preload directive**: Enables submission to [hstspreload.org](https://hstspreload.org) for built-in browser protection
- **IncludeSubDomains**: Applied to all subdomains for consistent protection

### Eliminated Configuration Conflicts
- Single source of truth for HSTS (middleware only)
- Prevents accidental misconfiguration
- Easier to maintain and audit

## Testing

All tests pass successfully:
```
PASS src/__tests__/middleware.test.ts
  Middleware Security Headers
    ✓ should add security headers to the response (2 ms)
```

## Commit Information

**Commit:** `474ef80406b13871edaf9a2162bfa452d4014b7f`
**Branch:** main
**Date:** Tue Feb 17 18:17:25 2026 -0300

## Next Steps (Optional)

For maximum security, consider submitting the domain to the HSTS preload list:
1. Ensure HTTPS is working correctly across all subdomains
2. Visit https://hstspreload.org/
3. Submit your domain for inclusion
4. Once preloaded, browsers will automatically use HTTPS even on first visit

## References

- [RFC 6797 - HTTP Strict Transport Security (HSTS)](https://datatracker.ietf.org/doc/html/rfc6797)
- [MDN Web Docs - Strict-Transport-Security](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Strict-Transport-Security)
- [HSTS Preload List](https://hstspreload.org/)
