import { z } from "zod";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const email = (missing: string) =>
  z.string().trim().min(1, missing).regex(EMAIL_RE, "Enter a full email address, like name@example.com.");
const name = (missing: string) => z.string().trim().min(1, missing).max(80, "Use 80 characters or fewer.");
// 72 is the most that Supabase Auth takes. config.jsonc sets the same minimum.
const newPassword = z.string().min(8, "Use at least 8 characters.").max(72, "Use 72 characters or fewer.");
const agreed = z.boolean().refine((v) => v, "Agree to the Terms and Privacy Policy to continue.");

export const signInSchema = z.object({
  email: email("Enter your email."),
  password: z.string().min(1, "Enter your password."),
  remember: z.boolean(),
});

export const signUpSchema = z.object({
  firstName: name("Enter your first name."),
  lastName: name("Enter your last name."),
  email: email("Enter your email."),
  password: newPassword,
  consent: agreed,
});

export const emailSchema = z.object({ email: email("Enter the email you signed up with.") });

export const newPasswordSchema = z
  .object({ password: newPassword, confirm: z.string() })
  .refine((v) => v.confirm === v.password, { path: ["confirm"], message: "The passwords don't match." });

export const termsSchema = z.object({ consent: agreed });
