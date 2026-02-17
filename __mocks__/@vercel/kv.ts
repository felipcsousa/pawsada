import { jest } from '@jest/globals';

export const kv = {
  incr: jest.fn(),
  expire: jest.fn(),
  ttl: jest.fn(),
  get: jest.fn(),
  set: jest.fn(),
};
