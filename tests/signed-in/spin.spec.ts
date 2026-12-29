import { expect, test } from "./fixtures";

// Fake ids far beyond Deezer's id range so they can't collide with real cached albums
const albums = [
  { id: "900000000000000011", name: "Blonde", artist: "Frank Ocean", release_date: "2016-08-20", genre: "R&B" },
  { id: "900000000000000012", name: "Rumours", artist: "Fleetwood Mac", release_date: "1977-02-04", genre: "Rock" },
  { id: "900000000000000013", name: "IGOR", artist: "Tyler, The Creator", release_date: "2019-05-17", genre: "Rap/Hip Hop" },
];

test("spins a random album from the filtered pool", async ({ page, seed }) => {
  await seed([
    { ...albums[0]!, status: "want_to_listen" },
    { ...albums[1]!, status: "listened" },
    { ...albums[2]!, status: "want_to_listen" },
  ]);
  await page.goto("/want-to-listen");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Spin" }).click();
  await expect(page).toHaveURL(/\/spin$/);

  const spin = page.getByRole("button", { name: /^Spin ·|No albums match/ });
  await expect(spin).toHaveText(/Spin · 3 albums/);

  // Narrow to one album: Want to Listen only, then drop IGOR's genre
  await page.getByRole("button", { name: /^Lists/ }).click();
  await page.getByRole("checkbox", { name: "Listened" }).click();
  await page.getByRole("button", { name: /^Genres/ }).click();
  await page.getByRole("group", { name: "genres" }).getByRole("checkbox", { name: "Rap/Hip Hop" }).click();
  await expect(spin).toHaveText(/Spin · 1 album$/);

  await spin.click();
  const result = page.getByRole("button", { name: "Blonde by Frank Ocean" });
  await expect(result).toContainText("R&B · 2016 · Want to Listen");

  // The usual album actions work from the spinner, and the result updates in place
  await result.click();
  await page.getByRole("dialog").getByRole("button", { name: "Mark as listened" }).click();
  await expect(page.getByRole("dialog").getByText("How was it?")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Skip" }).click();
  await expect(result).toContainText("R&B · 2016 · Listened");
});

test("says when the filters leave nothing to spin", async ({ page, seed }) => {
  await seed([{ ...albums[0]!, status: "want_to_listen" }]);
  await page.goto("/spin");
  await page.getByRole("button", { name: /^Lists/ }).click();
  await page.getByRole("checkbox", { name: "Want to Listen" }).click();
  await expect(page.getByRole("button", { name: "No albums match these filters" })).toBeDisabled();
});

test("signs out from the Search page", async ({ page, user }) => {
  void user;
  await page.goto("/search");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "Sign out" })).toHaveCount(0);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
});
