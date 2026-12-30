"use client";
// Session hooks used by the app shell. Data still flows through the services.
import { authService } from "@/features/auth";
import { notificationsService } from "./notifications";
import { useQuery } from "./useQuery";

export function useCurrentUser() {
  return useQuery("session:user", authService.currentUser);
}

export function useUnreadCount() {
  return useQuery("session:unread", notificationsService.unreadCount);
}
