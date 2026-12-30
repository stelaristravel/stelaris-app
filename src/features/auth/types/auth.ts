export type SignInInput = { email: string; password: string; remember: boolean };
export type SignUpInput = { firstName: string; lastName: string; email: string; password: string };

/** What the screens can ask for. The demo and the real accounts both answer it. */
export type AuthProvider = {
  signIn: (input: SignInInput) => Promise<void>;
  /** "check-email": the account opens once the email is confirmed, or it already existed. We never say which. */
  signUp: (input: SignUpInput) => Promise<"signed-in" | "check-email">;
  /** Returns whether the account is new. With real accounts the browser leaves for Google and it never returns. */
  googleSignIn: (mode: "sign-in" | "sign-up", next: string) => Promise<{ isNew: boolean }>;
  resendConfirmation: (email: string) => Promise<void>;
  sendResetLink: (email: string) => Promise<void>;
  /** After opening the reset link. Every session ends: the traveler signs in with the new password. */
  setNewPassword: (password: string) => Promise<void>;
  /** From Profile, knowing the current one. */
  changePassword: (current: string, next: string) => Promise<void>;
  acceptTerms: () => Promise<void>;
  signOut: () => Promise<void>;
  signOutOtherDevices: () => Promise<void>;
};
