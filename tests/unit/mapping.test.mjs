import { deepEqual, equal, match } from "node:assert/strict"
import { it } from "node:test"
import { issuesFor } from "#src/catalog/products.ts"
import { parseCSV } from "#src/import/csv.ts"
import { readExample } from "#src/import/example.ts"
import {
  mapCatalog,
  mappingError,
  needsMapping,
  suggest,
} from "#src/import/mapping.ts"

it("should suggest supplier columns by normalized header", () => {
  const source = parseCSV("Valor;Referência;Descrição\n10;0001;Tinta", "a.csv")
  deepEqual(suggest(source.headers), {
    sku: 1,
    name: 2,
    price: 0,
    category: -1,
    color: -1,
  })
  equal(needsMapping(source), true)
})

it("should require distinct source columns", () => {
  const headers = ["sku", "nome", "preco"]
  const columns = suggest(headers)
  equal(mappingError(headers, columns), "")
  match(mappingError(headers, { ...columns, sku: -1 }), /SKU/)
  match(mappingError(headers, { ...columns, price: 0 }), /apenas um campo/)
})

it("should map a reordered source into a catalog", () => {
  const source = parseCSV(
    "Valor;Referência;Descrição\n12,50;007;Cobre",
    "a.csv",
  )
  const [product] = mapCatalog(source, suggest(source.headers)).items
  equal(product.sku, "007")
  equal(product.price, "12,50")
  equal(product.name, "Cobre")
})

it("should recognize both supplier SKU aliases", () => {
  equal(suggest(["Código", "Nome", "Preço"]).sku, 0)
  equal(suggest(["Referência", "Nome", "Preço"]).sku, 0)
})

it("should find three affected products in the demo", () => {
  const source = readExample()
  const catalog = mapCatalog(source, suggest(source.headers))
  equal(catalog.items.length, 6)
  equal(issuesFor(catalog.items).filter((list) => list.length).length, 3)
})
