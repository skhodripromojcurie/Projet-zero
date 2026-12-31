import { test, expect } from "@playwright/test";

const seek = (page, time) =>
  page.locator("#position").evaluate((input, value) => {
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }, time);

test("l’épisode 3 se charge, se parcourt et revient à la même image", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("./episode-3.html");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", {
    timeout: 90000,
  });
  const frame = page.locator(".frame");
  await seek(page, 43.4);
  const met = await frame.screenshot();
  await seek(page, 62);
  expect((await frame.screenshot()).equals(met)).toBe(false);
  await seek(page, 43.4);
  expect((await frame.screenshot()).equals(met)).toBe(true);
  expect(errors).toEqual([]);
});
