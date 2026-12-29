import { test, expect } from "@playwright/test";
import { Page } from "@playwright/test";
import { loginViaUI } from "./helpers/auth";

/** The course sidebar starts closed (on every screen size); the top bar's menu button opens it. */
async function openCourseSidebar(page: Page) {
  await page.getByRole("button", { name: "Mostrar u ocultar el menú del curso" }).click();
}

test.describe("Navigation", () => {
  test.beforeEach(async ({ page }) => {
    await loginViaUI(page, "student1", "password123");
  });

  test("courses page lists at least one course", async ({ page }) => {
    await expect(page).toHaveURL(/\/courses$/);
    // Wait for cards to render (at least one "Abrir" or "Inscribirse" button)
    await expect(page.getByRole("button", { name: /abrir|inscribirse/i }).first()).toBeVisible();
  });

  test("opening a course navigates to its dashboard", async ({ page }) => {
    await page.getByRole("button", { name: /abrir/i }).first().click();
    await expect(page).toHaveURL(/\/courses\/\d+\/dashboard/);
  });

  test("sidebar Actividades link goes to the activities page", async ({ page }) => {
    await page.getByRole("button", { name: /abrir/i }).first().click();
    await expect(page).toHaveURL(/\/courses\/\d+\/dashboard/);

    await openCourseSidebar(page);
    await page.getByRole("navigation", { name: "Menú del curso" }).getByRole("button", { name: /actividades/i }).click();
    await expect(page).toHaveURL(/\/courses\/\d+\/activities/);
    await expect(page.getByText(/actividades/i).first()).toBeVisible();
  });

  test("clicking an activity card opens the solver", async ({ page }) => {
    await page.getByRole("button", { name: /abrir/i }).first().click();
    await openCourseSidebar(page);
    await page.getByRole("navigation", { name: "Menú del curso" }).getByRole("button", { name: /actividades/i }).click();
    await expect(page).toHaveURL(/\/courses\/\d+\/activities/);

    await page.getByRole("main").locator("[data-activityid]").first().click();
    await expect(page).toHaveURL(/\/courses\/\d+\/activities\/\d+/);
  });

  test("an activity card can be opened with the keyboard", async ({ page }) => {
    await page.getByRole("button", { name: /abrir/i }).first().click();
    await openCourseSidebar(page);
    await page.getByRole("navigation", { name: "Menú del curso" }).getByRole("button", { name: /actividades/i }).click();

    const card = page.getByRole("main").getByRole("link").first();
    await card.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/courses\/\d+\/activities\/\d+/);
  });
});
