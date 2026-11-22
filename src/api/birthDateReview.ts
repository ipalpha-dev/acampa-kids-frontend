import { api } from "./client";
import { bearer } from "../auth/store";

/** A child's birth date the church asks the family to confirm: the date it holds and, when it has seen another, that one. */
export interface BirthDateReviewItem {
  /** the child's IPAlpha person id */
  kidId: string;
  birthDate: string | null;
  otherDate: string | null;
}

export async function fetchBirthDateReviews(token: string): Promise<BirthDateReviewItem[]> {
  const answer = await api<{ items: BirthDateReviewItem[] }>("/api/birth-date-review", { headers: bearer(token), cache: "no-store" });
  return answer.items;
}

/** `birthDate` is YYYY-MM-DD: the date the family says is right. */
export async function confirmBirthDate(token: string, kidId: string, birthDate: string): Promise<void> {
  const headers = { ...bearer(token), "content-type": "application/json" };
  const body = JSON.stringify({ birthDate });
  await api(`/api/birth-date-review/${encodeURIComponent(kidId)}`, { method: "POST", headers, body });
}
