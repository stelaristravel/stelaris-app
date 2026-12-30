"use client";
// auth service (mock). No real accounts: credentials live in the persisted demo db.
import type { User } from "@/lib/types";
import { newId } from "@/lib/ids";
import { makeNotifications, N } from "@/mocks/notifications";
import { GONZALO } from "@/mocks/people";
import { useDb } from "@/store/db";
import { MESSAGES, request, ServiceError, write } from "@/services/core";

export const authService = {
  currentUser: () =>
    request((db) => db.users.find((u) => u.id === db.sessionUserId) ?? null, { latency: 0 }),

  signIn: (email: string, password: string) =>
    request(
      (db) => {
        const account = db.accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
        if (!account || account.password !== password) throw new ServiceError("auth", MESSAGES.auth);
        write(() => ({ sessionUserId: account.userId, onboardingPending: false }));
        return account.userId;
      },
      { network: true },
    ),

  /** Mock social sign-in, 800 ms: whoever signed up with that provider here, else the demo user (sign-in) or a new one. */
  socialSignIn: (provider: "google" | "apple" | "facebook", mode: "sign-in" | "sign-up") =>
    request(
      (db) => {
        const email = `jordan.${provider}@example.com`;
        const known = db.users.find((u) => u.email === email);
        if (known || (mode === "sign-in" && db.users.length > 0)) {
          const user = known ?? db.users[0];
          write(() => ({ sessionUserId: user.id, onboardingPending: false }));
          return { userId: user.id, isNew: false };
        }
        const user: User = {
          id: newId("u"),
          firstName: "Jordan",
          lastName: "Lee",
          email,
          plan: "free",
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
        return { userId: user.id, isNew: true };
      },
      { network: true, latency: 800 },
    ),

  signUp: (input: { firstName: string; lastName: string; email: string; password: string }) =>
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
        return user.id;
      },
      { network: true },
    ),

  /** Always "sends" — the success state names the address (A3). */
  sendResetLink: (email: string) => request(() => email.trim(), { network: true }),

  signOut: () => request(() => write(() => ({ sessionUserId: null })), { latency: 200 }),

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
};
