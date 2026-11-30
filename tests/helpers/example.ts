import type { Page } from "@playwright/test"

export async function startExampleReview(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Testar com exemplo" }).click()
  await page.getByRole("button", { name: "Revisar lote" }).click()
}
