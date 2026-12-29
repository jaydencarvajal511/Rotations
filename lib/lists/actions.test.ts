import { beforeEach, describe, expect, it, vi } from "vitest";

import { heartEntry, markAsListened, rateEntry, removeFromList } from "./actions";

const mocks = vi.hoisted(() => ({
  markListened: vi.fn(),
  removeEntry: vi.fn(),
  setReaction: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({}) }));
vi.mock("@/lib/supabase/entries", () => ({
  markListened: mocks.markListened,
  removeEntry: mocks.removeEntry,
  setReaction: mocks.setReaction,
}));

const id = "0b6f2a4e-3c1d-4e5f-8a9b-1c2d3e4f5a6b";

beforeEach(() => {
  vi.clearAllMocks();
});

describe.each([
  ["markAsListened", markAsListened, mocks.markListened],
  ["removeFromList", removeFromList, mocks.removeEntry],
] as const)("%s", (_name, action, helper) => {
  it("succeeds and refreshes both lists", async () => {
    helper.mockResolvedValue(true);
    await expect(action(id)).resolves.toEqual({ status: "ok" });
    expect(helper).toHaveBeenCalledWith(expect.anything(), id);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/want-to-listen");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/listened");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/spin");
  });

  it("reports an error when the entry is gone (or not the user's)", async () => {
    helper.mockResolvedValue(false);
    await expect(action(id)).resolves.toMatchObject({ status: "error" });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it.each(["", "not-a-uuid", 42, null])("rejects invalid id %j", async (bad) => {
    await expect(action(bad)).resolves.toMatchObject({ status: "error" });
    expect(helper).not.toHaveBeenCalled();
  });
});

describe("rateEntry", () => {
  it.each([1, 2, 3, null])("saves rating %j and refreshes the lists", async (rating) => {
    mocks.setReaction.mockResolvedValue(true);
    await expect(rateEntry(id, rating)).resolves.toEqual({ status: "ok" });
    expect(mocks.setReaction).toHaveBeenCalledWith(expect.anything(), id, { rating });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/listened");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/spin");
  });

  it.each([0, 4, 2.5, "3", undefined])("rejects rating %j without touching the database", async (rating) => {
    await expect(rateEntry(id, rating)).resolves.toMatchObject({ status: "error" });
    expect(mocks.setReaction).not.toHaveBeenCalled();
  });

  it("reports an error when no listened entry matched", async () => {
    mocks.setReaction.mockResolvedValue(false);
    await expect(rateEntry(id, 2)).resolves.toMatchObject({ status: "error" });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("rejects an invalid id", async () => {
    await expect(rateEntry("nope", 2)).resolves.toMatchObject({ status: "error" });
    expect(mocks.setReaction).not.toHaveBeenCalled();
  });
});

describe("heartEntry", () => {
  it.each([true, false])("saves hearted %j", async (hearted) => {
    mocks.setReaction.mockResolvedValue(true);
    await expect(heartEntry(id, hearted)).resolves.toEqual({ status: "ok" });
    expect(mocks.setReaction).toHaveBeenCalledWith(expect.anything(), id, { hearted });
  });

  it.each(["true", 1, null])("rejects %j", async (hearted) => {
    await expect(heartEntry(id, hearted)).resolves.toMatchObject({ status: "error" });
    expect(mocks.setReaction).not.toHaveBeenCalled();
  });
});
