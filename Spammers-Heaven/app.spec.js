import test, { expect } from "playwright/test";

/**
 * End-to-end check of the signup form.
 *
 * The server is expected to already be listening on port 8080, the
 * `baseURL` in the Playwright config. The test fills the three fields,
 * submits, and expects the thank-you page to show its confirmation text.
 */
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
