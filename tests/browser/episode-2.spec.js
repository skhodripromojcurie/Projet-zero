import { test, expect } from "@playwright/test";

const seek = (page, time) =>
  page.locator("#position").evaluate((input, value) => {
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }, time);

test("l’épisode 2 se charge, se parcourt et revient à la même image", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("./episode-2.html");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", {
    timeout: 90000,
  });
  const frame = page.locator(".frame");
  await seek(page, 43.4);
  const met = await frame.screenshot();
  await seek(page, 73);
  expect((await frame.screenshot()).equals(met)).toBe(false);
  await seek(page, 43.4);
  expect((await frame.screenshot()).equals(met)).toBe(true);
  expect(errors).toEqual([]);
});

test("on passe d’un épisode à l’autre et la page des modèles tourne", async ({
  page,
}) => {
  await page.goto("./modeles.html?modele=enfant");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", {
    timeout: 90000,
  });
  const frame = page.locator(".frame");
  const before = await frame.screenshot();
  await page.getByRole("button", { name: "Profil" }).click();
  expect((await frame.screenshot()).equals(before)).toBe(false);
  await page.getByRole("link", { name: "Épisode 2" }).click();
  await expect(page).toHaveURL(/episode-2\.html/);
  await page.getByRole("link", { name: /Épisode 1/ }).click();
  await expect(page).toHaveURL(/episode-1\.html/);
});
