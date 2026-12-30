// Supabase Auth errors in the app's words. It reads the stable `code`, never the message.
import { MESSAGES, ServiceError } from "@/services/core";

type AuthErrorLike = { name?: string; code?: string; message?: string };

export function toServiceError(error: AuthErrorLike): ServiceError {
  if (error.name === "AuthRetryableFetchError") {
    return new ServiceError("offline", "We can't connect right now. Check your connection and try again.");
  }
  if (error.name === "AuthSessionMissingError") return new ServiceError("expired", MESSAGES.expired);
  switch (error.code) {
    case "invalid_credentials":
      return new ServiceError("auth", MESSAGES.auth);
    case "email_not_confirmed":
      return new ServiceError("unconfirmed", MESSAGES.unconfirmed);
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return new ServiceError("rate_limited", MESSAGES.rate_limited);
    case "current_password_required":
    case "current_password_invalid":
      return new ServiceError("auth", "That's not your current password.");
    case "same_password":
      return new ServiceError("invalid", "Choose a password you haven't used here.");
    case "weak_password":
      return new ServiceError("invalid", "Choose a stronger password.");
    case "session_not_found":
    case "session_expired":
    case "bad_jwt":
    case "user_not_found":
      return new ServiceError("expired", MESSAGES.expired);
    default:
      return new ServiceError("forced", MESSAGES.forced);
  }
}

/**
 * "Too many emails" only comes back for addresses that have an account, so showing it would tell who is registered.
 * It also means a link was sent moments ago: the usual "check your inbox" stays true.
 */
export const hidesAccount = (error: AuthErrorLike) => error.code === "over_email_send_rate_limit";
