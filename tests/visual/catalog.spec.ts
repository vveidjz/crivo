import { expect, test as it } from "@playwright/test"
import { startExampleReview } from "#tests/helpers/example.ts"

it.use({
  viewport: { width: 1280, height: 900 },
  deviceScaleFactor: 1,
  colorScheme: "light",
  reducedMotion: "reduce",
  locale: "pt-BR",
})

it("should match the review screenshot", async ({ page }): Promise<void> => {
  await page.goto("/")
  await startExampleReview(page)
  await page.getByLabel("Só com pendências").check()
  await expect(page.locator("tbody tr")).toHaveCount(3)
  await expect(
    page.getByRole("table", { name: "Produtos do arquivo" }),
  ).toHaveScreenshot("review.png", { animations: "disabled" })
})

it("should match the preview screenshot", async ({ page }): Promise<void> => {
  await page.goto("/")
  await startExampleReview(page)
  await page.getByRole("button", { name: "Prévia do catálogo" }).click()
  await expect(page.getByRole("article")).toHaveCount(6)
  await expect(page.locator(".cards")).toHaveScreenshot("preview.png", {
    animations: "disabled",
  })
})

it("should match the mapping screenshot", async ({ page }): Promise<void> => {
  await page.goto("/")
  await page.getByRole("button", { name: "Testar com exemplo" }).click()
  await expect(page.getByRole("combobox")).toHaveCount(5)
  await expect(
    page.getByRole("dialog", { name: "Mapear colunas" }),
  ).toHaveScreenshot("mapping.png", { animations: "disabled" })
})

it("should match the welcome screenshot", async ({ page }): Promise<void> => {
  await page.goto("/")
  await expect(page.locator(".hero-welcome")).toHaveScreenshot("welcome.png", {
    animations: "disabled",
  })
})
