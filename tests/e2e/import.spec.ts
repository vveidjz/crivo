import { expect, test as it } from "@playwright/test"
import { startExampleReview } from "#tests/helpers/example.ts"

it("should open a CSV with canonical headers", async ({
  page,
}): Promise<void> => {
  await page.goto("/")
  await page
    .getByLabel("Arquivo CSV")
    .setInputFiles("tests/fixtures/catalog.csv")
  await expect(page.locator("tbody tr")).toHaveCount(1)
  await expect(page.locator("tbody")).toContainText("0007")
  await expect(page.locator("tbody")).toContainText("Papel, azul")
})

it("should keep a corrected draft when a replacement is declined", async ({
  page,
}): Promise<void> => {
  await page.goto("/")
  await startExampleReview(page)
  await page.getByRole("button", { name: "Editar Marfim, registro 5" }).click()
  await page.getByLabel("SKU", { exact: true }).fill("T-005")
  await page.getByRole("button", { name: "Salvar correção" }).click()
  page.once("dialog", (dialog): Promise<void> => dialog.dismiss())
  await page
    .getByLabel("Arquivo CSV")
    .setInputFiles("tests/fixtures/catalog.csv")
  await expect(page.locator("tbody")).toContainText("T-005")
  await expect(page.locator("tbody tr")).toHaveCount(6)
})

it("should map supplier columns using the first product as a sample", async ({
  page,
}): Promise<void> => {
  await page.goto("/")
  await page
    .getByLabel("Arquivo CSV")
    .setInputFiles("tests/fixtures/supplier.csv")
  const form = page.getByRole("dialog", { name: "Mapear colunas" })
  await expect(form.getByLabel("SKU")).toHaveValue("1")
  await form.getByLabel("Preço").selectOption("1")
  await expect(
    form.getByRole("button", { name: "Revisar lote" }),
  ).toBeDisabled()
  await form.getByLabel("Preço").selectOption("0")
  await form.getByRole("button", { name: "Revisar lote" }).click()
  await expect(page.locator("tbody tr")).toHaveCount(1)
  await expect(page.locator("tbody")).toContainText("Argila")
})

it("should let a first-time visitor cancel the example and import the downloaded CSV", async ({
  page,
}, testInfo): Promise<void> => {
  await page.goto("/")
  const welcome = page.getByRole("heading", {
    name: "Importe e revise seu catálogo",
  })
  await expect(welcome).toBeVisible()
  await expect(page.getByRole("table")).toHaveCount(0)
  await expect(
    page.getByRole("navigation", { name: "Visualizações" }),
  ).toHaveCount(0)

  const example = page.getByRole("button", { name: "Testar com exemplo" })
  await example.click()
  await expect(
    page.getByRole("dialog", { name: "Mapear colunas" }),
  ).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(example).toBeFocused()

  const downloaded = page.waitForEvent("download")
  await page.getByRole("link", { name: "Baixar CSV de exemplo" }).click()
  const download = await downloaded
  const file = testInfo.outputPath(download.suggestedFilename())
  await download.saveAs(file)
  const choosing = page.waitForEvent("filechooser")
  await page.getByRole("button", { name: "Importar meu CSV" }).click()
  await (await choosing).setFiles(file)
  const mapping = page.getByRole("dialog", { name: "Mapear colunas" })
  await expect(mapping.getByLabel("SKU")).toHaveValue("0")
  await mapping.getByRole("button", { name: "Revisar lote" }).click()
  await expect(page.locator("tbody tr")).toHaveCount(6)
  await expect(
    page.getByRole("heading", { name: "Produtos do arquivo" }),
  ).toBeFocused()
})

it("should return home by keyboard and start another import after discarding corrections", async ({
  page,
}): Promise<void> => {
  await page.goto("/?exemplo=fornecedor")
  await page.getByRole("button", { name: "Revisar lote" }).click()
  await page.getByRole("button", { name: "Editar Marfim, registro 5" }).click()
  await page.getByLabel("SKU", { exact: true }).fill("T-005")
  await page.getByRole("button", { name: "Salvar correção" }).click()

  const home = page.getByRole("button", { name: "Crivo, voltar ao início" })
  await home.focus()
  page.once("dialog", (dialog): Promise<void> => dialog.dismiss())
  await page.keyboard.press("Enter")
  await expect(page.locator("tbody")).toContainText("T-005")
  page.once("dialog", (dialog): Promise<void> => dialog.accept())
  await home.click()
  await expect(
    page.getByRole("heading", { name: "Importe e revise seu catálogo" }),
  ).toBeFocused()
  await expect(page.getByRole("table")).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole("dialog")).toHaveCount(0)
  const choosing = page.waitForEvent("filechooser")
  await page.getByRole("button", { name: "Importar meu CSV" }).click()
  await (await choosing).setFiles("tests/fixtures/catalog.csv")
  await expect(page.locator("tbody tr")).toHaveCount(1)
  await expect(page.locator("tbody")).toContainText("0007")
})
