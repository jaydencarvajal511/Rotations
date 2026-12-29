"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { entryIdSchema, ratingSchema } from "@/lib/schemas/entry";
import { markListened, removeEntry, setReaction, type Reaction } from "@/lib/supabase/entries";
import { createClient } from "@/lib/supabase/server";

export type EntryActionResult = { status: "ok" } | { status: "error"; message: string };

const NOT_FOUND = "That album isn't in your lists anymore.";

function revalidateLists() {
  revalidatePath("/want-to-listen");
  revalidatePath("/listened");
  revalidatePath("/spin");
}

export async function markAsListened(entryId: unknown): Promise<EntryActionResult> {
  const id = entryIdSchema.safeParse(entryId);
  if (!id.success) return { status: "error", message: NOT_FOUND };

  const updated = await markListened(await createClient(), id.data);
  if (!updated) return { status: "error", message: NOT_FOUND };

  revalidateLists();
  return { status: "ok" };
}

export async function removeFromList(entryId: unknown): Promise<EntryActionResult> {
  const id = entryIdSchema.safeParse(entryId);
  if (!id.success) return { status: "error", message: NOT_FOUND };

  const removed = await removeEntry(await createClient(), id.data);
  if (!removed) return { status: "error", message: NOT_FOUND };

  revalidateLists();
  return { status: "ok" };
}

const INVALID_REACTION = "That reaction couldn't be saved.";

async function react(entryId: unknown, reaction: Reaction): Promise<EntryActionResult> {
  const id = entryIdSchema.safeParse(entryId);
  if (!id.success) return { status: "error", message: NOT_FOUND };

  const updated = await setReaction(await createClient(), id.data, reaction);
  if (!updated) return { status: "error", message: NOT_FOUND };

  revalidateLists();
  return { status: "ok" };
}

/** Rates a listened album 1–3, or clears the rating with null. */
export async function rateEntry(entryId: unknown, rating: unknown): Promise<EntryActionResult> {
  const parsed = ratingSchema.nullable().safeParse(rating);
  if (!parsed.success) return { status: "error", message: INVALID_REACTION };
  return react(entryId, { rating: parsed.data });
}

export async function heartEntry(entryId: unknown, hearted: unknown): Promise<EntryActionResult> {
  const parsed = z.boolean().safeParse(hearted);
  if (!parsed.success) return { status: "error", message: INVALID_REACTION };
  return react(entryId, { hearted: parsed.data });
}
