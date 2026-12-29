import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AlbumSummary } from "@/lib/schemas/album";

import { AlbumSearchResults } from "./album-search-results";

const { saveAlbum, getAlbumDetails } = vi.hoisted(() => ({
  saveAlbum: vi.fn(),
  getAlbumDetails: vi.fn(),
}));
vi.mock("@/lib/albums/actions", () => ({ saveAlbum, getAlbumDetails }));
const lists = vi.hoisted(() => ({ rateEntry: vi.fn(), heartEntry: vi.fn() }));
vi.mock("@/lib/lists/actions", () => lists);

const albums: AlbumSummary[] = [
  {
    id: "1",
    name: "Back to Black",
    artist: "Amy Winehouse",
    coverUrl: null,
    releaseDate: "2006-10-27",
    genre: null,
    storeUrl: "https://www.deezer.com/album/1",
  },
  {
    id: "2",
    name: "folklore",
    artist: "Taylor Swift",
    coverUrl: null,
    releaseDate: null,
    genre: null,
    storeUrl: null,
  },
];

beforeEach(() => {
  saveAlbum.mockReset();
  getAlbumDetails.mockReset().mockResolvedValue(null);
});

async function openAlbum(name: string) {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: new RegExp(name, "i") }));
  return { user, dialog: await screen.findByRole("dialog") };
}

describe("AlbumSearchResults", () => {
  it("lists each result with title and artist", () => {
    render(<AlbumSearchResults albums={albums} initialStatuses={{}} />);
    const list = screen.getByRole("list", { name: "Search results" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(within(list).getByText("Amy Winehouse")).toBeInTheDocument();
  });

  it("opens a detail view with artist, year, and store link", async () => {
    render(<AlbumSearchResults albums={albums} initialStatuses={{}} />);
    const { dialog } = await openAlbum("Back to Black");
    expect(within(dialog).getByRole("heading", { name: "Back to Black" })).toBeInTheDocument();
    expect(within(dialog).getByText("2006")).toBeInTheDocument();
    expect(within(dialog).getByRole("link", { name: /deezer/i })).toHaveAttribute(
      "href",
      "https://www.deezer.com/album/1",
    );
  });

  it("fetches the release year when search results lack it", async () => {
    getAlbumDetails.mockResolvedValue({ ...albums[1], releaseDate: "2020-07-24" });
    render(<AlbumSearchResults albums={albums} initialStatuses={{}} />);
    const { dialog } = await openAlbum("folklore");
    expect(await within(dialog).findByText("2020")).toBeInTheDocument();
    expect(getAlbumDetails).toHaveBeenCalledWith("2");
  });

  it("doesn't refetch when the year is already known", async () => {
    render(<AlbumSearchResults albums={albums} initialStatuses={{}} />);
    await openAlbum("Back to Black");
    expect(getAlbumDetails).not.toHaveBeenCalled();
  });

  it("hides the year and store link when unknown", async () => {
    render(<AlbumSearchResults albums={albums} initialStatuses={{}} />);
    const { dialog } = await openAlbum("folklore");
    expect(within(dialog).queryByText("•")).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("link")).not.toBeInTheDocument();
  });

  it("marks albums already in a list instead of offering to add", async () => {
    render(<AlbumSearchResults albums={albums} initialStatuses={{ "1": "listened" }} />);
    const { dialog } = await openAlbum("Back to Black");
    expect(within(dialog).getByText("This album is already in rotation!")).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: /add to want to listen/i })).not.toBeInTheDocument();
  });

  it("saves and then remembers the album is in rotation", async () => {
    saveAlbum.mockResolvedValue({ status: "added", entryId: "entry-1" });
    render(<AlbumSearchResults albums={albums} initialStatuses={{}} />);
    const { user, dialog } = await openAlbum("Back to Black");

    await user.click(within(dialog).getByRole("button", { name: /add to want to listen/i }));
    expect(await within(dialog).findByText("Saved to Want to Listen")).toBeInTheDocument();
    expect(saveAlbum).toHaveBeenCalledWith("1", "want_to_listen");

    await user.keyboard("{Escape}");
    const reopened = await openAlbum("Back to Black");
    expect(within(reopened.dialog).getByText("This album is already in rotation!")).toBeInTheDocument();
  });

  it("can add straight to Listened", async () => {
    saveAlbum.mockResolvedValue({ status: "added", entryId: "entry-1" });
    render(<AlbumSearchResults albums={albums} initialStatuses={{}} />);
    const { user, dialog } = await openAlbum("Back to Black");

    await user.click(within(dialog).getByRole("button", { name: /add to listened/i }));
    expect(await within(dialog).findByText("Saved to Listened")).toBeInTheDocument();
    expect(saveAlbum).toHaveBeenCalledWith("1", "listened");

    // Straight on to a one-tap reaction for the new entry
    lists.rateEntry.mockResolvedValue({ status: "ok" });
    expect(within(dialog).getByText("How was it?")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Liked it" }));
    expect(lists.rateEntry).toHaveBeenCalledWith("entry-1", 3);
  });

  it("doesn't offer a reaction after adding to Want to Listen", async () => {
    saveAlbum.mockResolvedValue({ status: "added", entryId: "entry-1" });
    render(<AlbumSearchResults albums={albums} initialStatuses={{}} />);
    const { user, dialog } = await openAlbum("Back to Black");
    await user.click(within(dialog).getByRole("button", { name: /add to want to listen/i }));
    await within(dialog).findByText("Saved to Want to Listen");
    expect(within(dialog).queryByText("How was it?")).not.toBeInTheDocument();
  });

  it("marks albums already in a list instead of offering either add", async () => {
    render(<AlbumSearchResults albums={albums} initialStatuses={{ "1": "want_to_listen" }} />);
    const { dialog } = await openAlbum("Back to Black");
    expect(within(dialog).queryByRole("button", { name: /add to/i })).not.toBeInTheDocument();
  });

  it("shows the error and keeps the add button on failure", async () => {
    saveAlbum.mockResolvedValue({ status: "error", message: "Please sign in again." });
    render(<AlbumSearchResults albums={albums} initialStatuses={{}} />);
    const { user, dialog } = await openAlbum("Back to Black");

    await user.click(within(dialog).getByRole("button", { name: /add to want to listen/i }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Please sign in again.");
    expect(within(dialog).getByRole("button", { name: /add to want to listen/i })).toBeEnabled();
  });
});
