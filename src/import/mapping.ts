import {
  type Catalog,
  productLabels,
  requiredFields,
} from "#src/catalog/products.ts"
import { normalizeHeader, type Source } from "#src/import/csv.ts"

export const fields = [...requiredFields, "category", "color"] as const
type Field = (typeof fields)[number]
export type Columns = Record<Field, number>

const aliases: Partial<Record<Field, string[]>> = {
  sku: ["referencia", "codigo"],
  name: ["descricao"],
  price: ["valor"],
}

export function isOptionalField(field: Field) {
  return field === "category" || field === "color"
}

export function suggest(headers: string[]): Columns {
  const names = headers.map(normalizeHeader)
  const columns: Columns = {
    sku: -1,
    name: -1,
    price: -1,
    category: -1,
    color: -1,
  }
  for (const field of fields) {
    const exact = names.indexOf(normalizeHeader(productLabels[field]))
    columns[field] =
      exact >= 0
        ? exact
        : names.findIndex((name) => aliases[field]?.includes(name))
  }
  return columns
}

export function needsMapping(source: Source) {
  const names = source.headers.map(normalizeHeader)
  return (
    !requiredFields.every((field) =>
      names.includes(normalizeHeader(productLabels[field])),
    ) ||
    names.some(
      (name) =>
        !fields.some((field) => normalizeHeader(productLabels[field]) === name),
    )
  )
}

export function mappingError(headers: string[], columns: Columns): string {
  const selected = new Set<number>()
  for (const field of fields) {
    const index = columns[field]
    if (index === -1 && isOptionalField(field)) continue
    if (!Number.isInteger(index) || index < 0 || index >= headers.length)
      return "Escolha uma coluna para " + productLabels[field] + "."
    if (selected.has(index))
      return "Use a coluna “" + headers[index] + "” em apenas um campo."
    selected.add(index)
  }
  return ""
}

export function mapCatalog(source: Source, columns: Columns): Catalog {
  const problem = mappingError(source.headers, columns)
  if (problem) throw Error(problem)
  const items = source.rows.map((row) => ({
    sku: row[columns.sku],
    name: row[columns.name],
    price: row[columns.price],
    category: row[columns.category],
    color: row[columns.color],
  }))
  return { fileName: source.fileName, example: source.example, items }
}
