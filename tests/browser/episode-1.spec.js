import { test, expect } from "@playwright/test";

test("l’épisode 1 par les yeux d’Adam se charge et revient à la même image", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("./episode-1.html");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", {
    timeout: 90000,
  });
  const seek = (time) =>
    page.locator("#position").evaluate((input, value) => {
      input.value = value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }, time);
  const frame = page.locator(".frame");
  await seek(4);
  const hands = await frame.screenshot();
  await seek(70);
  expect((await frame.screenshot()).equals(hands)).toBe(false);
  await seek(4);
  expect((await frame.screenshot()).equals(hands)).toBe(true);
  expect(errors).toEqual([]);
});
