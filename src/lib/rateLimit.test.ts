import { checkRateLimit, RateLimitConfig } from './rateLimit';
import { kv } from '@vercel/kv';
import { jest } from '@jest/globals';

describe('checkRateLimit', () => {
  const config: RateLimitConfig = {
    maxRequests: 5,
    windowMs: 60000,
    keyPrefix: 'test',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should allow request when within limit', async () => {
    (kv.incr as jest.Mock).mockResolvedValue(1);
    (kv.ttl as jest.Mock).mockResolvedValue(59);

    const result = await checkRateLimit('ip1', config);

    expect(result.success).toBe(true);
    expect(result.remaining).toBe(4);
    expect(kv.incr).toHaveBeenCalledWith('ratelimit:v2:test:ip1');
    expect(kv.expire).toHaveBeenCalledWith('ratelimit:v2:test:ip1', 60);
  });

  it('should not call expire on subsequent requests', async () => {
    (kv.incr as jest.Mock).mockResolvedValue(2);
    (kv.ttl as jest.Mock).mockResolvedValue(58);

    const result = await checkRateLimit('ip1', config);

    expect(result.success).toBe(true);
    expect(result.remaining).toBe(3);
    expect(kv.expire).not.toHaveBeenCalled();
  });

  it('should block request when limit exceeded', async () => {
    (kv.incr as jest.Mock).mockResolvedValue(6);
    (kv.ttl as jest.Mock).mockResolvedValue(50);

    const result = await checkRateLimit('ip1', config);

    expect(result.success).toBe(false);
    expect(result.remaining).toBe(0);
  });

  it('should fail open (allow request) when kv throws error', async () => {
    (kv.incr as jest.Mock).mockRejectedValue(new Error('Connection failed'));

    const result = await checkRateLimit('ip1', config);

    expect(result.success).toBe(true);
    // Should fallback to default window
    expect(result.resetAt).toBeGreaterThan(Date.now());
  });

  it('should force expire if ttl is -1 (no expiration)', async () => {
    (kv.incr as jest.Mock).mockResolvedValue(2);
    (kv.ttl as jest.Mock).mockResolvedValue(-1);

    const result = await checkRateLimit('ip1', config);

    expect(result.success).toBe(true);
    expect(kv.expire).toHaveBeenCalledWith('ratelimit:v2:test:ip1', 60);
    expect(result.resetAt).toBeGreaterThan(Date.now());
  });
});
