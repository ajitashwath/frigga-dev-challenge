import { test, expect } from "@playwright/test";
test("create, edit, drag, reload, star, find and delete", async ({ page }) => {
  await page.goto("/");
  const button = (name) => page.getByRole("button", { name, exact: true });
  await expect(page.locator("article")).toHaveCount(11);
  await button("Add application").click();
  const form = page.getByRole("dialog");
  for (const [label, value] of [
    ["Company", "Example"],
    ["Job title", "Developer"],
    ["Location", "Delhi"],
  ])
    await form.getByLabel(label).fill(value);
  await form.getByRole("button", { name: "Add application" }).click();
  const card = page.locator("article").filter({ hasText: "Example" });
  await card.locator(".card").click();
  await form.getByLabel("Notes").fill("Call Monday");
  await button("Save changes").click();
  await expect(form).toHaveCount(0);
  await card.dragTo(page.locator(".s1 h3"));
  await expect(page.locator(".s1")).toContainText("Example");
  await page.reload();
  await expect(page.locator(".s1")).toContainText("Example");
  await button("Star Example").click();
  await expect(button("Star Example")).toHaveAttribute("aria-pressed", "true");
  await button("Starred").click();
  await button("List view").click();
  await page.getByLabel("Search applications").fill("delhi");
  await expect(page.locator("article")).toHaveCount(1);
  await page.getByLabel("Filter").selectOption("Hybrid");
  await expect(card).toHaveCount(0);
  await button("Clear filters").click();
  await card.locator(".card").click();
  await expect(form.getByLabel("Notes")).toHaveValue("Call Monday");
  await button("Delete").click();
  await button("Confirm delete").click();
  await expect(card).toHaveCount(0);
  await button("Insights").click();
  await expect(page.locator("h2")).toContainText("11 applications");
});
test("mobile layout fits and supports keyboard-friendly stage changes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator("article").first().locator(".card").click();
  await page.getByRole("combobox", { name: "Stage" }).selectOption("Offer");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.locator(".s2")).toContainText("Linear");
  await page
    .locator(".s2 article")
    .filter({ hasText: "Linear" })
    .locator(".card")
    .click();
  await page.getByRole("combobox", { name: "Stage" }).selectOption("Applied");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.locator(".s0")).toContainText("Linear");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
});

test("failed edit preserves the note and allows retry", async ({ page }) => {
  await page.goto("/");
  await page.locator("article").first().locator(".card").click();
  await page.getByLabel("Notes").fill("Keep this draft");
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByLabel("Notes")).toHaveValue("Keep this draft");
  await page.route(
    "**/api/applications/*",
    (route) => route.fulfill({ status: 500, json: { error: "Try again" } }),
    { times: 1 },
  );
  const save = page.getByRole("button", { name: "Save changes" });
  await save.click();
  await expect(page.getByRole("alert")).toContainText("Try again");
  await expect(page.getByLabel("Notes")).toHaveValue("Keep this draft");
  await save.click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("company and date ordering are scoped to each stage", async ({ page }) => {
  await page.goto("/");
  const applied = page.locator(".s0 .company");
  const interview = page.locator(".s1 .company");
  await page.getByLabel("Sort").selectOption("Company A–Z");
  await expect(applied).toHaveText(["Airbnb", "Linear", "Spotify", "Vercel"]);
  await expect(interview).toHaveText(["Dropbox", "Figma", "Notion"]);
  await page.getByLabel("Sort").selectOption("Oldest first");
  await expect(applied).toHaveText(["Airbnb", "Vercel", "Spotify", "Linear"]);
  await expect(interview).toHaveText(["Dropbox", "Notion", "Figma"]);
});
test("equal dates keep a consistent order when the API order changes", async ({
  page,
}) => {
  const jobs = [
    { _id: "03", company: "Cedar", stage: "Applied" },
    { _id: "02", company: "Elm", stage: "Interview" },
    { _id: "01", company: "Pine", stage: "Applied" },
  ].map((job) => ({
    ...job,
    date: "2026-04-15",
    role: "Developer",
    location: "Delhi",
    mode: "Remote",
    type: "Full-time",
    notes: "",
    starred: false,
  }));
  let reversed = false;
  await page.route("**/api/applications", (route) =>
    route.fulfill({ json: reversed ? [...jobs].reverse() : jobs }),
  );
  for (const reverse of [false, true]) {
    reversed = reverse;
    await page.goto("/");
    for (const sort of ["Newest first", "Oldest first"]) {
      await page.getByLabel("Sort").selectOption(sort);
      await expect(page.locator(".s0 .company")).toHaveText(["Pine", "Cedar"]);
      await expect(page.locator(".s1 .company")).toHaveText(["Elm"]);
    }
  }
});
for (const [timezoneId, date, expected] of [
  ["America/Los_Angeles", "2026-03-08", "Mar 8, 2026"],
  ["Asia/Kolkata", "2026-03-08", "Mar 8, 2026"],
  ["Pacific/Apia", "2011-12-30", "Dec 30, 2011"],
  ["Pacific/Kiritimati", "2026-01-01", "Jan 1, 2026"],
]) {
  test(
    "calendar date stays stable in " + timezoneId,
    async ({ browser, baseURL }) => {
      const page = await browser.newPage({ timezoneId, baseURL });
      await page.route("**/api/applications", async (route) => {
        const response = await route.fetch();
        const [job] = await response.json();
        await route.fulfill({ json: [{ ...job, date }] });
      });
      await page.goto("/");
      await expect(page.locator(".date")).toContainText(expected);
      await page.close();
    },
  );
}
