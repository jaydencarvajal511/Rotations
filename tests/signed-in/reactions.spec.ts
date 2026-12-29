import { expect, test } from "./fixtures";

// Fake ids far beyond Deezer's id range so they can't collide with real cached albums
const albums = [
  { id: "900000000000000021", name: "Blonde", artist: "Frank Ocean", release_date: "2016-08-20", genre: "R&B" },
  { id: "900000000000000022", name: "Rumours", artist: "Fleetwood Mac", release_date: "1977-02-04", genre: "Rock" },
  { id: "900000000000000023", name: "IGOR", artist: "Tyler, The Creator", release_date: "2019-05-17", genre: "Rap/Hip Hop" },
];

function listTitles(page: import("@playwright/test").Page, name: string) {
  return page.getByRole("list", { name }).getByRole("listitem").locator(".font-semibold").allTextContents();
}

test("rates an album right after marking it listened, and keeps the rating", async ({ page, seed }) => {
  await seed([{ ...albums[0]!, status: "want_to_listen" }]);
  await page.goto("/want-to-listen");

  await page.getByRole("button", { name: /Blonde/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Mark as listened" }).click();

  await expect(dialog.getByText("How was it?")).toBeVisible();
  await dialog.getByRole("button", { name: "Liked it" }).click();
  await expect(dialog.getByRole("button", { name: "Liked it" })).toHaveAttribute("aria-pressed", "true");
  await dialog.getByRole("button", { name: "Done" }).click();
  await expect(dialog).toBeHidden();

  // Saved: the Listened row shows it, and so does the popup after a reload
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Listened" }).click();
  await expect(page.getByRole("button", { name: /^Blonde/ })).toContainText("Liked it");
  await page.reload();
  await page.getByRole("button", { name: /^Blonde/ }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Liked it" })).toHaveAttribute("aria-pressed", "true");

  // Tapping the chosen face again clears it
  await page.getByRole("dialog").getByRole("button", { name: "Liked it" }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Liked it" })).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /^Blonde/ })).not.toContainText("Liked it");
});

test("hearts an album from its Listened row", async ({ page, seed }) => {
  await seed([{ ...albums[0]!, status: "listened" }]);
  await page.goto("/listened");

  const heart = page.getByRole("button", { name: "Heart Blonde" });
  await expect(heart).toHaveAttribute("aria-pressed", "false");
  await heart.click();
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("button", { name: "Heart Blonde" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Heart Blonde" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Heart Blonde" })).toHaveAttribute("aria-pressed", "false");
});

test("sorts Listened by rating", async ({ page, seed }) => {
  await seed([
    { ...albums[0]!, status: "listened", rating: 2 },
    { ...albums[1]!, status: "listened", rating: 3 },
    { ...albums[2]!, status: "listened" },
  ]);
  await page.goto("/listened");
  await page.getByRole("button", { name: "Sort" }).click();
  await page.getByRole("group", { name: "Sort by" }).getByRole("button", { name: /^Rating/ }).click();
  expect(await listTitles(page, "Listened")).toEqual(["Rumours", "Blonde", "IGOR"]);
  await expect(page).toHaveURL(/sort=rating&dir=desc/);
});

test("rates an album added straight to Listened from search", async ({ page, user }) => {
  void user;
  await page.goto("/search?q=back%20to%20black%20amy%20winehouse");
  await page.getByRole("button", { name: /Back to Black/i }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Add to Listened" }).click();
  await expect(dialog.getByText("Saved to Listened")).toBeVisible();
  await dialog.getByRole("button", { name: "It was okay" }).click();
  await expect(dialog.getByRole("button", { name: "It was okay" })).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.getByRole("alert")).toHaveCount(0);
});
