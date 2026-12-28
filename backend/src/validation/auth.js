import { z } from 'zod';

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/[0-9]/, 'Password must contain a number');

export const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email address').max(180);

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name').max(120),
  email: emailSchema,
  password: passwordSchema,
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  language: z.enum(['en', 'de', 'fr', 'ar']).optional(),
  consent: z.boolean().optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password').max(128),
});

export const forgotSchema = z.object({ email: emailSchema });

export const resetSchema = z.object({
  token: z.string().min(20),
  password: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});

export const verifyEmailSchema = z.object({ token: z.string().min(20) });

export const mfaCodeSchema = z.object({
  code: z.string().trim().min(6).max(12),
});

export const mfaVerifySchema = z.object({
  ticket: z.string().min(20),
  code: z.string().trim().min(6).max(12),
});

export const mfaDisableSchema = z.object({
  password: z.string().min(1),
  code: z.string().trim().min(6).max(12),
});

export const setupSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: emailSchema,
  password: passwordSchema,
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  avatarUrl: z.string().url().max(500).optional().or(z.literal('')),
  language: z.enum(['en', 'de', 'fr', 'ar']).optional(),
  notifEmail: z.boolean().optional(),
  notifSms: z.boolean().optional(),
  notifInapp: z.boolean().optional(),
  marketingOptIn: z.boolean().optional(),
});
