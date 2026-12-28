import { describe, expect, it } from 'vitest';
import {
  hashPassword, verifyPassword, randomToken, sha256, timingSafeEqual,
} from '../src/utils/crypto.js';
import { hasPermission } from '../src/services/permissions.js';

describe('password hashing', () => {
  it('hashes to an argon2id digest and verifies the original', async () => {
    const hash = await hashPassword('Demo1234!');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    await expect(verifyPassword(hash, 'Demo1234!')).resolves.toBe(true);
    await expect(verifyPassword(hash, 'Wrong1234!')).resolves.toBe(false);
  });
});

describe('tokens', () => {
  it('creates url-safe random tokens of the expected size', () => {
    const token = randomToken(32);
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(token.length).toBeGreaterThan(30);
    expect(randomToken(32)).not.toBe(token);
  });

  it('hashes deterministically with sha256', () => {
    expect(sha256('autolux')).toBe(sha256('autolux'));
    expect(sha256('autolux')).toHaveLength(64);
    expect(sha256('autolux')).not.toBe(sha256('AutoLux'));
  });

  it('compares equal-length strings safely', () => {
    expect(timingSafeEqual('abc', 'abc')).toBe(true);
    expect(timingSafeEqual('abc', 'abd')).toBe(false);
    expect(timingSafeEqual('abc', 'abcd')).toBe(false);
  });
});

describe('hasPermission', () => {
  it('grants the wildcard permission to super admins', () => {
    expect(hasPermission(['*'], 'settings:manage')).toBe(true);
  });

  it('checks exact permission keys', () => {
    expect(hasPermission(['vehicles:read'], 'vehicles:read')).toBe(true);
    expect(hasPermission(['vehicles:read'], 'vehicles:write')).toBe(false);
    expect(hasPermission(['vehicles:read'], null)).toBe(true);
  });
});
