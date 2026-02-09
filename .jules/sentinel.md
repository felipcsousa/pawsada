## 2024-05-22 - [Race Condition in Rate Limiting]
**Vulnerability:** A race condition was identified in the `checkRateLimit` function where `kv.get` and `kv.set` were used non-atomically. This allowed concurrent requests to bypass the rate limit counter.
**Learning:** When using key-value stores like Redis/Vercel KV for counters, always use atomic operations (`incr`) instead of read-modify-write patterns.
**Prevention:** Use `kv.incr` for counters and handle expiration atomically or immediately after creation. Ensure unit tests mock the KV store to simulate concurrent behavior or verify atomic calls.
