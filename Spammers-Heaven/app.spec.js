import test, { expect } from "playwright/test";

test("user can sign up for newsletter", async ({ page }) => {
  const email = "test@mail.com";
  const username = "testUser";
  const name = "Mandy";

  await page.goto("/");

  await page.getByLabel("Name", { exact: true }).fill(name);
  await page.getByLabel("Username", { exact: true }).fill(username);
  await page.getByLabel("Email").fill(email);

  await page.getByRole("button", { name: "Sign Up" }).click();

  expect(page.getByText("Thanks for")).toBeVisible();
});
