"use client";
// Demo accounts: no real sign-in, credentials live in the simulated database.
import type { User } from "@/lib/types";
import type { AuthProvider, SignInInput, SignUpInput } from "../types/auth";
import { newId } from "@/lib/ids";
import { makeNotifications, N } from "@/mocks/notifications";
import { GONZALO } from "@/mocks/people";
import { useDb } from "@/store/db";
import { MESSAGES, request, ServiceError, sessionUserId, write } from "@/services/core";

export const demoAuth = {
  signIn: ({ email, password }: SignInInput) =>
    request(
      (db) => {
        const account = db.accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
        if (!account || account.password !== password) throw new ServiceError("auth", MESSAGES.auth);
        write(() => ({ sessionUserId: account.userId, onboardingPending: false }));
      },
      { network: true },
    ),

  /** Mock Google sign-in, 800 ms: whoever signed up with it here, else the demo user (sign-in) or a new one. */
  googleSignIn: (mode: "sign-in" | "sign-up") =>
    request(
      (db) => {
        const email = "jordan.google@example.com";
        const known = db.users.find((u) => u.email === email);
        if (known || (mode === "sign-in" && db.users.length > 0)) {
          const user = known ?? db.users[0];
          write(() => ({ sessionUserId: user.id, onboardingPending: false }));
          return { isNew: false };
        }
        const user: User = {
          id: newId("u"),
          firstName: "Jordan",
          lastName: "Lee",
          email,
          plan: "free",
          homeAirports: [],
          interests: [],
          companions: [],
          loyalty: [],
        };
        write((s) => ({
          users: [...s.users, user],
          sessionUserId: user.id,
          onboardingPending: true,
          notifications: [...s.notifications, ...makeNotifications(user.id, new Date(), [{ ...N.welcome(), minutesAgo: 0, read: false }])],
        }));
        return { isNew: true };
      },
      { network: true, latency: 800 },
    ),

  signUp: (input: SignUpInput) =>
    request(
      (db) => {
        const email = input.email.trim().toLowerCase();
        if (db.accounts.some((a) => a.email.toLowerCase() === email)) {
          throw new ServiceError("invalid", "An account with this email already exists. Sign in instead.");
        }
        const user: User = {
          id: newId("u"),
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          email,
          plan: "free",
          homeAirports: [],
          interests: [],
          companions: [],
          loyalty: [],
        };
        write((s) => ({
          users: [...s.users, user],
          accounts: [...s.accounts, { userId: user.id, email, password: input.password }],
          sessionUserId: user.id,
          onboardingPending: true,
          notifications: [...s.notifications, ...makeNotifications(user.id, new Date(), [{ ...N.welcome(), minutesAgo: 0, read: false }])],
        }));
        return "signed-in" as const;
      },
      { network: true },
    ),

  /** Always "sends" — the success state names the address (A3). */
  sendResetLink: () => request(() => undefined, { network: true }),

  resendConfirmation: () => request(() => undefined, { network: true }),

  setNewPassword: () => request(() => undefined, { network: true }),

  acceptTerms: () => request(() => undefined, { network: true }),

  signOut: () => request(() => void write(() => ({ sessionUserId: null })), { latency: 200 }),

  /** Always succeeds after checking the current password. */
  changePassword: (current: string, next: string) =>
    request(
      (db) => {
        const uid = sessionUserId(db);
        const account = db.accounts.find((a) => a.userId === uid);
        if (account && account.password !== current) throw new ServiceError("auth", "That's not your current password.");
        write((s) => ({ accounts: s.accounts.map((a) => (a.userId === uid ? { ...a, password: next } : a)) }));
      },
      { network: true },
    ),

  signOutOtherDevices: () => request(() => undefined, { network: true }),

  skipSignIn: () => {
    const db = useDb.getState();
    const existing = db.users[0];
    if (existing) {
      write(() => ({ sessionUserId: existing.id, onboardingPending: false }));
      return existing.id;
    }
    write((s) => ({
      users: [...s.users, GONZALO],
      sessionUserId: GONZALO.id,
      onboardingPending: false,
    }));
    return GONZALO.id;
  },
} satisfies AuthProvider & { skipSignIn: () => string };
