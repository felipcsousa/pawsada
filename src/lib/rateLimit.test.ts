import { jest } from '@jest/globals';
import { checkRateLimit } from './rateLimit';

const mockFetch = jest.fn() as jest.Mock;
global.fetch = mockFetch;

describe('checkRateLimit', () => {
  const config: import('./rateLimit').RateLimitConfig = {
    maxRequests: 5,
    windowMs: 60000,
    keyPrefix: 'test',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
    process.env.CLOUDFLARE_RATE_LIMIT_URL = 'https://ratelimit.example.com';
    process.env.CLOUDFLARE_RATE_LIMIT_SECRET = 'test-secret';
    process.env.NODE_ENV = 'test';
  });

  it('should allow request when within limit', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, remaining: 4, resetAt: Date.now() + 59000 }),
    });

    const result = await checkRateLimit('ip1', config);

    expect(result.success).toBe(true);
    expect(result.remaining).toBe(4);
    expect(mockFetch).toHaveBeenCalledWith(
      'https://ratelimit.example.com',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer test-secret',
        }),
      }),
    );
  });

  it('should block request when limit exceeded', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: false, remaining: 0, resetAt: Date.now() + 50000 }),
    });

    const result = await checkRateLimit('ip1', config);

    expect(result.success).toBe(false);
    expect(result.remaining).toBe(0);
  });

  it('should fail open (allow request) in development when worker is unavailable', async () => {
    process.env.NODE_ENV = 'development';
    mockFetch.mockRejectedValueOnce(new Error('Connection failed'));

    const result = await checkRateLimit('ip1', config);

    expect(result.success).toBe(true);
    expect(result.resetAt).toBeGreaterThan(Date.now());
  });

  it('should fail closed (block request) in production when worker is unavailable', async () => {
    process.env.NODE_ENV = 'production';
    mockFetch.mockRejectedValueOnce(new Error('Connection failed'));

    const result = await checkRateLimit('ip1', config);

    expect(result.success).toBe(false);
    expect(result.remaining).toBe(0);
  });

  it('should fail open in development when env vars are missing', async () => {
    process.env.NODE_ENV = 'development';
    delete process.env.CLOUDFLARE_RATE_LIMIT_URL;

    const result = await checkRateLimit('ip1', config);

    expect(result.success).toBe(true);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('should fail closed in production when env vars are missing', async () => {
    process.env.NODE_ENV = 'production';
    delete process.env.CLOUDFLARE_RATE_LIMIT_URL;

    const result = await checkRateLimit('ip1', config);

    expect(result.success).toBe(false);
    expect(result.remaining).toBe(0);
    expect(mockFetch).not.toHaveBeenCalled();
  });
});
