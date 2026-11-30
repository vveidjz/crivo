import { expect, test as it, type Page } from "@playwright/test"
import { startExampleReview } from "#tests/helpers/example.ts"

async function upload(
  page: Page,
  text: string | Buffer,
  name = "fornecedor.csv",
): Promise<void> {
  await page.getByLabel("Arquivo CSV").setInputFiles({
    name,
    mimeType: "text/csv",
    buffer: typeof text === "string" ? Buffer.from(text) : text,
  })
}

it("should open catalogs from the prototype and let users recover from invalid storage", async ({
  page,
}): Promise<void> => {
  await page.goto("/")
  await page.evaluate((): void =>
    localStorage.setItem(
      "crivo.catalog.v1",
      JSON.stringify({
        fileName: "legado.csv",
        example: false,
        items: [{ sku: "001", nome: "Legado", preco: "9,90" }],
      }),
    ),
  )
  await page.reload()
  await expect(page.getByRole("article")).toContainText("Legado")
  await page.evaluate((): void =>
    localStorage.setItem("crivo.catalog.v1", '{"items":null}'),
  )
  await page.reload()
  await expect(page.getByRole("alert")).toContainText("recuperar")
  await expect(
    page.getByRole("button", { name: "Importar meu CSV" }),
  ).toBeVisible()
  await expect(page.getByRole("table")).toHaveCount(0)
})

it("should block incomplete batches and reopen confirmed data", async ({
  page,
}): Promise<void> => {
  await page.goto("/")
  await startExampleReview(page)
  const confirm = page.getByRole("button", { name: "Confirmar lote" })
  await expect(confirm).toBeDisabled()
  await page
    .getByLabel("Arquivo CSV")
    .setInputFiles("tests/fixtures/catalog.csv")
  await confirm.click()
  await page.getByRole("button", { name: "Crivo, voltar ao início" }).click()
  await expect(
    page.getByRole("button", { name: "Importar meu CSV" }),
  ).toBeVisible()
  await page.reload()
  await expect(
    page.getByRole("heading", { name: "Catálogo confirmado" }),
  ).toBeVisible()
  await expect(page.getByRole("article")).toContainText("0007")
})

it("should preserve the previous confirmed catalog until replacement succeeds", async ({
  page,
}): Promise<void> => {
  await page.goto("/")
  await upload(page, 'sku,nome,preco\n009,Original,"3,50"', "primeiro.csv")
  const confirm = page.getByRole("button", {
    name: "Confirmar lote",
    exact: true,
  })
  await confirm.click()
  await upload(page, "sku,nome,preco\n008,Segundo,12")
  await page.reload()
  await expect(page.getByRole("article")).toContainText("Original")
  await upload(page, "sku,nome,preco\n008,Segundo,12")
  page.once("dialog", (dialog): Promise<void> => dialog.dismiss())
  await confirm.click()
  await expect(confirm).toBeEnabled()
  await page.evaluate((): void => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = (): never => {
      Storage.prototype.setItem = original
      throw new DOMException("Quota", "QuotaExceededError")
    }
  })
  page.once("dialog", (dialog): Promise<void> => dialog.accept())
  await confirm.click()
  await expect(page.getByRole("alert")).toContainText("Não foi possível salvar")
  expect(
    await page.evaluate((): string | null =>
      localStorage.getItem("crivo.catalog.v1"),
    ),
  ).toContain("Original")
  page.once("dialog", (dialog): Promise<void> => dialog.accept())
  await confirm.click()
  await page.reload()
  await expect(page.getByRole("article")).toContainText("Segundo")
})

it("should refresh the saved catalog across tabs and preserve an active draft", async ({
  page,
  context,
}): Promise<void> => {
  await page.goto("/")
  await upload(page, "sku,nome,preco\n001,Original,10")
  await page.getByRole("button", { name: "Confirmar lote" }).click()
  const other = await context.newPage()
  await other.goto("/")
  await upload(other, "sku,nome,preco\n002,Segundo,20")
  other.once("dialog", (dialog): Promise<void> => dialog.accept())
  await other.getByRole("button", { name: "Confirmar lote" }).click()
  await expect(page.getByRole("article")).toContainText("Segundo")
  await upload(page, "sku,nome,preco\n003,Rascunho,30")
  await page.getByRole("button", { name: /Editar Rascunho/ }).click()
  await page.getByLabel("Nome", { exact: true }).fill("Corrigido")
  await page.getByRole("button", { name: "Salvar correção" }).click()
  await upload(other, "sku,nome,preco\n004,Terceiro,40")
  other.once("dialog", (dialog): Promise<void> => dialog.accept())
  await other.getByRole("button", { name: "Confirmar lote" }).click()
  await expect(page.getByRole("alert")).toContainText("outra aba")
  await expect(page.getByRole("table")).toContainText("Corrigido")
})
