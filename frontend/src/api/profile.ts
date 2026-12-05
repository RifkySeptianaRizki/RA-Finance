import { apiRequest } from "./client";
import type { Profile } from "@/types/database";

export interface ProfileInput {
  full_name: string | null;
  avatar_url?: string | null;
  cycle_start_day?: number;
}

export function fetchProfile(): Promise<Profile> {
  return apiRequest<Profile>("/profile");
}

export function updateProfile(input: ProfileInput): Promise<Profile> {
  return apiRequest<Profile>("/profile", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}
