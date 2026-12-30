import { test, expect } from "@playwright/test";

test("l’essai par les yeux d’Adam se charge et revient à la même image", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("./essai-reveil.html");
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
  await seek(12.5);
  expect((await frame.screenshot()).equals(hands)).toBe(false);
  await seek(4);
  expect((await frame.screenshot()).equals(hands)).toBe(true);
  expect(errors).toEqual([]);
});
