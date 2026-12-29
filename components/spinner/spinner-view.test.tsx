import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ListEntry } from "@/lib/supabase/entries";

import { SpinnerView } from "./spinner-view";

const actions = vi.hoisted(() => ({
  markAsListened: vi.fn(),
  removeFromList: vi.fn(),
  rateEntry: vi.fn(),
  heartEntry: vi.fn(),
}));
vi.mock("@/lib/lists/actions", () => actions);

function entry(
  id: string,
  name: string,
  artist: string,
  genre: string | null,
  releaseDate: string,
  status: ListEntry["status"] = "want_to_listen",
): ListEntry {
  return {
    id,
    status,
    addedAt: "2026-09-01T00:00:00Z",
    listenedAt: status === "listened" ? "2026-09-02T00:00:00Z" : null,
    rating: status === "listened" ? 3 : null,
    hearted: false,
    album: { id: `album-${id}`, name, artist, coverUrl: null, releaseDate, genre, storeUrl: null },
  };
}

const entries = [
  entry("1", "Blonde", "Frank Ocean", "R&B", "2016-08-20"),
  entry("2", "Rumours", "Fleetwood Mac", "Rock", "1977-02-04", "listened"),
  entry("3", "IGOR", "Tyler, The Creator", "Rap/Hip Hop", "2019-05-17"),
];

function renderSpinner(list = entries) {
  render(<SpinnerView entries={list} />);
  return userEvent.setup();
}

const spinButton = () => screen.getByRole("button", { name: /^Spin ·|No albums match/ });
const filter = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name}`) });

beforeEach(() => {
  vi.clearAllMocks();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("SpinnerView", () => {
  it("starts with every album selected and nothing picked", () => {
    renderSpinner();
    expect(spinButton()).toHaveTextContent("Spin · 3 albums");
    expect(screen.getByText(/Can’t decide\?/)).toBeInTheDocument();
    expect(filter("Lists")).toHaveTextContent("Both");
    expect(filter("Rating")).toHaveTextContent("All");
    expect(filter("Genres")).toHaveTextContent("All (3)");
    expect(filter("Years")).toHaveTextContent("All (1977–2019)");
    expect(filter("Artists")).toHaveTextContent("All (3)");
  });

  it("shows a random album from the pool when spun", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const user = renderSpinner();
    await user.click(spinButton());
    expect(screen.getByRole("button", { name: "Rumours by Fleetwood Mac" })).toHaveTextContent(
      "Rock · 1977 · Listened",
    );
  });

  it("doesn't pick the same album twice in a row", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const user = renderSpinner();
    await user.click(spinButton());
    expect(screen.getByRole("button", { name: /^Blonde by/ })).toBeInTheDocument();
    await user.click(spinButton());
    expect(screen.queryByRole("button", { name: /^Blonde by/ })).not.toBeInTheDocument();
  });

  it("narrows the pool by list", async () => {
    const user = renderSpinner();
    await user.click(filter("Lists"));
    await user.click(screen.getByRole("checkbox", { name: "Listened" }));
    expect(filter("Lists")).toHaveTextContent("Want to Listen");
    expect(spinButton()).toHaveTextContent("Spin · 2 albums");
  });

  it("narrows the pool by genre and can select none or all", async () => {
    const user = renderSpinner();
    await user.click(filter("Genres"));
    const genres = screen.getByRole("group", { name: "genres" });
    await user.click(within(genres).getByRole("checkbox", { name: "Rock" }));
    expect(filter("Genres")).toHaveTextContent("2 of 3");
    expect(spinButton()).toHaveTextContent("Spin · 2 albums");

    await user.click(screen.getByRole("button", { name: "Select none" }));
    expect(spinButton()).toHaveTextContent("No albums match these filters");
    expect(spinButton()).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Select all" }));
    expect(spinButton()).toHaveTextContent("Spin · 3 albums");
  });

  it("searches artists and scopes select all / none to the matches", async () => {
    const user = renderSpinner();
    await user.click(filter("Artists"));
    await user.type(screen.getByRole("searchbox", { name: "Search artists" }), "frank");
    const artists = screen.getByRole("group", { name: "artists" });
    expect(within(artists).getAllByRole("checkbox").map((c) => c.closest("label")?.textContent)).toEqual([
      "Frank Ocean1",
    ]);

    await user.click(screen.getByRole("button", { name: "Select none" }));
    expect(filter("Artists")).toHaveTextContent("2 of 3");
    expect(spinButton()).toHaveTextContent("Spin · 2 albums");
  });

  it("narrows Listened albums by rating and to hearted ones", async () => {
    const user = renderSpinner();
    await user.click(filter("Rating"));
    await user.click(screen.getByRole("checkbox", { name: "Liked it" }));
    expect(filter("Rating")).toHaveTextContent("3 of 4");
    // Only Rumours is listened (and liked); the Want to Listen albums stay
    expect(spinButton()).toHaveTextContent("Spin · 2 albums");

    await user.click(screen.getByRole("checkbox", { name: "Only hearted albums" }));
    expect(filter("Rating")).toHaveTextContent("Hearted · 3 of 4");
    expect(spinButton()).toHaveTextContent("No albums match these filters");
  });

  it("asks how it was after marking the pick as listened", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    actions.markAsListened.mockResolvedValue({ status: "ok" });
    const user = renderSpinner();
    await user.click(spinButton());
    await user.click(screen.getByRole("button", { name: /^Blonde by/ }));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: /mark as listened/i }));
    expect(await within(screen.getByRole("dialog")).findByText("How was it?")).toBeInTheDocument();
  });

  it("names both ends of the year slider", async () => {
    const user = renderSpinner();
    await user.click(filter("Years"));
    // Base UI hides the thumbs until it can measure layout, which jsdom can't do
    const from = screen.getByLabelText("From year");
    const to = screen.getByLabelText("To year");
    expect(from).toHaveAttribute("type", "range");
    expect(from).toHaveValue("1977");
    expect(to).toHaveValue("2019");
    expect(from).toHaveAttribute("aria-valuetext", expect.stringMatching(/^1977\b/));
  });

  it("opens the picked album's actions", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    actions.markAsListened.mockResolvedValue({ status: "ok" });
    const user = renderSpinner();
    await user.click(spinButton());
    await user.click(screen.getByRole("button", { name: /^Blonde by/ }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: /mark as listened/i }));
    expect(actions.markAsListened).toHaveBeenCalledWith("1");
  });

  it("clears the pick once the album is removed", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const user = userEvent.setup();
    const { rerender } = render(<SpinnerView entries={entries} />);
    await user.click(spinButton());
    expect(screen.getByRole("button", { name: /^Blonde by/ })).toBeInTheDocument();

    rerender(<SpinnerView entries={entries.filter((e) => e.id !== "1")} />);
    expect(screen.queryByRole("button", { name: /^Blonde by/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Can’t decide\?/)).toBeInTheDocument();
  });

  it("points to search when there's nothing saved", () => {
    renderSpinner([]);
    expect(screen.getByRole("link", { name: /search for albums/i })).toHaveAttribute("href", "/search");
    expect(screen.queryByRole("button", { name: /^Spin/ })).not.toBeInTheDocument();
  });
});
