import { expect, test as it } from "@playwright/test"
import { startExampleReview } from "#tests/helpers/example.ts"

it("should clear both SKU warnings when one duplicate is fixed", async ({
  page,
}): Promise<void> => {
  await page.goto("/")
  await startExampleReview(page)
  await page.getByLabel("Só com pendências").check()
  await expect(page.locator("tbody tr")).toHaveCount(3)
  await page.getByRole("button", { name: "Editar Marfim, registro 5" }).click()
  await page.getByLabel("SKU", { exact: true }).fill("T-005")
  await page.getByRole("button", { name: "Salvar correção" }).click()
  await expect(page.locator("tbody tr")).toHaveCount(1)
  await expect(page.locator("tbody")).toContainText("Azul profundo")
})
