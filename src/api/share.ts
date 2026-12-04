import { api } from "./client";
import { bearer } from "../auth/store";

/**
 * What the camp asks of the family about THEMSELVES that they have not shared yet (Kevyn, 2026-12-04): a responsável
 * holds `responsavel` through their kid and shares nothing about themselves until they confirm. Ids + kinds only.
 */
export type SharedKind = "email" | "phone" | "document" | "address" | "medical" | "school" | "emergencyContact";

export interface ShareAsk {
  /** asked and not shared yet (sorted) */
  kinds: SharedKind[];
  /** why, per kind, in the five languages */
  reasons: Partial<Record<SharedKind, Record<string, string>>>;
}

export async function fetchShareAsk(token: string): Promise<ShareAsk> {
  return api<ShareAsk>("/api/share", { headers: bearer(token), cache: "no-store" });
}

/** all-or-nothing: exactly the `kinds` shown. 409 `SHARE_CHANGED` = the list changed — show it again. */
export async function confirmShare(token: string, kinds: readonly SharedKind[]): Promise<ShareAsk> {
  return api("/api/share/confirm", { method: "POST", headers: { ...bearer(token), "content-type": "application/json" }, body: JSON.stringify({ kinds }) });
}
