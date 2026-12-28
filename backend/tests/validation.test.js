import { describe, expect, it } from 'vitest';
import {
  loginSchema, passwordSchema, registerSchema, resetSchema, updateProfileSchema,
} from '../src/validation/auth.js';

describe('passwordSchema', () => {
  it('accepts a password with letters and numbers', () => {
    expect(passwordSchema.safeParse('Demo1234!').success).toBe(true);
  });

  it('rejects short or all-letter passwords', () => {
    expect(passwordSchema.safeParse('Ab1').success).toBe(false);
    expect(passwordSchema.safeParse('onlyletters').success).toBe(false);
  });
});

describe('registerSchema', () => {
  it('normalises email casing and whitespace', () => {
    const parsed = registerSchema.parse({
      fullName: '  Jane Driver ',
      email: '  Jane@Example.COM ',
      password: 'Secure123',
    });
    expect(parsed.fullName).toBe('Jane Driver');
    expect(parsed.email).toBe('jane@example.com');
  });

  it('rejects malformed emails and short names', () => {
    expect(registerSchema.safeParse({ fullName: 'J', email: 'jane@example.com', password: 'Secure123' }).success).toBe(false);
    expect(registerSchema.safeParse({ fullName: 'Jane', email: 'not-an-email', password: 'Secure123' }).success).toBe(false);
  });
});

describe('loginSchema', () => {
  it('requires a password of at least one character', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: '' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'x' }).success).toBe(true);
  });
});

describe('resetSchema', () => {
  it('requires a token and a strong-ish password', () => {
    expect(resetSchema.safeParse({ token: 'short', password: 'Secure123' }).success).toBe(false);
    expect(resetSchema.safeParse({ token: 'x'.repeat(32), password: 'weak' }).success).toBe(false);
    expect(resetSchema.safeParse({ token: 'x'.repeat(32), password: 'Secure123' }).success).toBe(true);
  });
});

describe('updateProfileSchema', () => {
  it('accepts camelCase profile fields', () => {
    const parsed = updateProfileSchema.parse({
      fullName: 'Jane Driver',
      phone: '+1 555 0100',
      language: 'ar',
      notifEmail: false,
      marketingOptIn: true,
    });
    expect(parsed.language).toBe('ar');
    expect(parsed.notifEmail).toBe(false);
  });

  it('rejects unsupported languages and malformed avatar URLs', () => {
    expect(updateProfileSchema.safeParse({ language: 'es' }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ avatarUrl: 'not a url' }).success).toBe(false);
  });
});
