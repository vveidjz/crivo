import { parse } from "csv-parse/browser/esm/sync"
import { maxProducts } from "#src/catalog/products.ts"
import type { Source } from "#src/import/types.ts"

export const normalizeHeader = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")

export function parseCSV(
  text: string,
  fileName: string,
  example = false,
): Source {
  const firstLine = text
    .trimStart()
    .split(/[\r\n]/, 1)[0]
    .replace(/"(?:[^"]|"")*"/g, "")
  const separator = firstLine.includes(";") ? ";" : ","
  let records: string[][]
  try {
    records = parse(text, {
      delimiter: separator,
      skip_empty_lines: true,
      relax_column_count: true,
      bom: true,
    })
  } catch {
    throw Error("Confira as aspas e os separadores do CSV.")
  }
  const [headers = [], ...rows] = records
    .map((row): string[] => row.map((value): string => value.trim()))
    .filter((row): boolean => row.length > 1 || row[0] !== "")
  const names = headers.map(normalizeHeader)
  if (headers.length < 3)
    throw Error("Inclua pelo menos três colunas para SKU, nome e preço.")
  if (names.includes("") || new Set(names).size !== names.length)
    throw Error("Cada coluna precisa de um nome único.")
  if (!rows.length || rows.length > maxProducts)
    throw Error(`Escolha um lote de 1 a ${maxProducts} produtos.`)
  const invalid = rows.findIndex(
    (row): boolean => row.length !== headers.length,
  )
  if (invalid >= 0)
    throw Error(
      "O registro " +
        (invalid + 1) +
        " tem uma quantidade de campos diferente do cabeçalho.",
    )
  return { headers, rows, fileName, example }
}

export async function readFile(file: File): Promise<Source> {
  if (!file.name.toLowerCase().endsWith(".csv") || file.size > 256 * 1024)
    throw Error("Escolha um arquivo .csv de até 256 KiB.")
  const bytes = await file.arrayBuffer()
  let text: string
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes)
  } catch {
    throw Error("Salve o CSV em UTF-8 antes de abrir.")
  }
  return parseCSV(text, file.name)
}
