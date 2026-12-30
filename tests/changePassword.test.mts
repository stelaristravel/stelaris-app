import assert from "node:assert/strict";
import { test } from "node:test";

// A browser signed in through an email link, and a stand-in for Supabase Auth that only knows one password.
process.env.NEXT_PUBLIC_SUPABASE_URL = "http://auth.test";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test";

const base64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
const user = { id: "u1", email: "ana@example.test", aud: "authenticated", app_metadata: {}, user_metadata: {}, created_at: "" };
const expires_at = Math.floor(Date.now() / 1000) + 3600;
const session = {
  access_token: `${base64({ alg: "HS256", typ: "JWT" })}.${base64({ sub: user.id, email: user.email, exp: expires_at })}.${base64("x")}`,
  refresh_token: "r1",
  token_type: "bearer",
  expires_in: 3600,
  expires_at,
  user,
};

const jar = new Map([["sb-auth-auth-token", `base64-${base64(session)}`]]);
Object.defineProperty(globalThis, "document", {
  value: {
    get cookie() {
      return [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
    },
    set cookie(line: string) {
      const [name, value] = line.split(";")[0].split("=");
      jar.set(name, value);
    },
  },
});

let password = "right-one";
globalThis.fetch = async (input, init) => {
  const path = new URL(String(input)).pathname;
  const body = init?.body ? JSON.parse(String(init.body)) : {};
  if (path.endsWith("/token")) {
    return body.password === password
      ? Response.json(session)
      : Response.json({ code: "invalid_credentials", message: "" }, { status: 400, headers: { "x-supabase-api-version": "2024-01-01" } });
  }
  // Like Supabase on a session opened by an email link: it doesn't look at current_password.
  if (init?.method === "PUT") password = body.password;
  return Response.json(user);
};

const { accountAuth } = await import("@/features/auth/service/accountAuth");

test("changing the password needs the current one, also right after confirming the email", async () => {
  await assert.rejects(accountAuth.changePassword("wrong-one", "new-pass-1"), { code: "auth", message: "That's not your current password." });
  assert.equal(password, "right-one");
  await accountAuth.changePassword("right-one", "new-pass-1");
  assert.equal(password, "new-pass-1");
});
