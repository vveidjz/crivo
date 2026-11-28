import { parseCSV } from "#src/catalog.ts"
import { sampleCSV } from "#src/sample.ts"

export const sampleUrl = `data:text/csv;charset=utf-8,${encodeURIComponent(sampleCSV)}`

export function readExample() {
  return parseCSV(sampleCSV, "tintas-fornecedor.csv", true)
}
