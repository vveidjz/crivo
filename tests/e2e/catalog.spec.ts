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

it("should keep the current batch on invalid files or cancelled mapping", async ({
  page,
}): Promise<void> => {
  await page.goto("/")
  await startExampleReview(page)
  for (const [csv, message] of [
    ['nome;sku;preco\n"a;b;1', "aspas"],
    ["Nome;nome;Preço\na;b;1", "único"],
    ["sku;nome;preco\na;b", "registro 1"],
    ["sku;nome;preco\n" + "a;b;1\n".repeat(201), "1 a 200"],
  ]) {
    await upload(page, csv)
    await expect(page.getByRole("alert")).toContainText(message)
  }
  await upload(page, Buffer.from([255]))
  await expect(page.getByRole("alert")).toContainText("UTF-8")
  await upload(page, Buffer.alloc(262145))
  await expect(page.getByRole("alert")).toContainText("256 KiB")
  await page.getByRole("button", { name: "Testar mapeamento" }).click()
  await page.getByRole("button", { name: "Cancelar" }).click()
  await expect(page.locator("tbody tr")).toHaveCount(6)
  await expect(
    page.getByRole("button", { name: "Confirmar lote" }),
  ).toBeDisabled()
})

it("should map supplier data, fix all pending records, and reopen the saved catalog", async ({
  page,
  context,
}): Promise<void> => {
  await page.goto("/")
  await upload(
    page,
    '\uFEFFValor;Referência;Descrição\r\n89,90;0001;"Papel, ""Azul"""\r\na combinar;0001;Tinta',
  )
  const mapping = page.getByRole("dialog", { name: "Mapear colunas" })
  await expect(mapping.getByLabel("SKU")).toHaveValue("1")
  await mapping.getByLabel("Preço").selectOption("1")
  await expect(
    mapping.getByRole("button", { name: "Revisar lote" }),
  ).toBeDisabled()
  await mapping.getByLabel("Preço").selectOption("0")
  await mapping.getByRole("button", { name: "Revisar lote" }).click()
  await page.getByLabel("Só com pendências").check()
  await expect(page.locator("tbody tr")).toHaveCount(2)
  await page.getByRole("button", { name: "Editar Tinta, registro 2" }).click()
  await page.getByLabel("SKU", { exact: true }).fill("0002")
  await page.getByLabel("Preço em reais").fill("0")
  await page.getByRole("button", { name: "Salvar correção" }).click()
  await expect(page.getByRole("dialog")).toBeVisible()
  await page.getByLabel("Preço em reais").fill("109,90")
  await page.getByRole("button", { name: "Salvar correção" }).click()
  await expect(page.getByText("Nenhuma pendência neste lote.")).toBeVisible()
  await page.getByRole("button", { name: "Prévia do catálogo" }).click()
  await expect(
    page.getByRole("article").filter({ hasText: "Tinta" }),
  ).toContainText("109,90")
  await page.getByRole("button", { name: "Confirmar lote" }).click()
  await page.close()
  const reopened = await context.newPage()
  await reopened.goto("/?exemplo=fornecedor")
  await expect(
    reopened.getByRole("heading", { name: "Catálogo confirmado" }),
  ).toBeVisible()
  await expect(reopened.getByRole("article")).toHaveCount(2)
  await expect(reopened.getByRole("article").first()).toContainText("0001")
  await expect(reopened.getByRole("article").first()).toContainText(
    'Papel, "Azul"',
  )
  await expect(reopened.getByRole("article").last()).toContainText("0002")
})

it("should preserve multiline fields when only the price changes", async ({
  page,
}): Promise<void> => {
  await page.goto("/")
  await upload(page, 'sku,nome,preco\n007,"Papel\r\nazul",13')
  await page.getByRole("button", { name: /Editar Papel/ }).click()
  await page.getByLabel("Preço em reais").fill("14")
  await page.getByRole("button", { name: "Salvar correção" }).click()
  await page.getByRole("button", { name: "Confirmar lote" }).click()
  await page.reload()
  expect(
    await page.getByRole("article").getByRole("heading").textContent(),
  ).toBe("Papel\r\nazul")
  await expect(page.getByRole("article")).toContainText("14,00")
})

it("should leave an untouched draft without asking to discard corrections", async ({
  page,
}): Promise<void> => {
  await page.goto("/")
  await upload(page, "sku,nome,preco\n001,Tinta,10")
  await page.getByRole("button", { name: /Editar Tinta/ }).click()
  await page.getByRole("button", { name: "Salvar correção" }).click()
  await page.getByRole("button", { name: /voltar ao início/ }).click()
  await expect(
    page.getByRole("heading", { name: "Importe e revise seu catálogo" }),
  ).toBeVisible()
})

it("should keep the edit action reachable with a long supplier SKU", async ({
  page,
}): Promise<void> => {
  await page.setViewportSize({ width: 900, height: 800 })
  await page.goto("/")
  await upload(page, `sku,nome,preco\n${"FORNECEDOR_".repeat(12)},Tinta,13`)
  const edit = page.getByRole("button", { name: /Editar Tinta/ })
  await expect(edit).toBeInViewport({ ratio: 1 })
  await edit.click()
  await expect(
    page.getByRole("dialog", { name: "Editar produto" }),
  ).toBeVisible()
})
