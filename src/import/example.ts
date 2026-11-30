import { parseCSV } from "#src/import/csv.ts"
import type { Source } from "#src/import/types.ts"

const sampleCSV = `Referência;Descrição;Valor;Categoria;Cor
T-001;Argila;89,90;Tinta mineral;#ba7961
T-002;Musgo;94,50;Tinta mineral;#788c75
T-003;Azul profundo;a combinar;Esmalte;#435a80
T-004;Areia;85,00;Tinta mineral;#e4c99c
T-004;Marfim;85,00;Tinta mineral;#ede6d7
T-006;Cobre;119,00;Esmalte;#98694f
`

export const sampleUrl = `data:text/csv;charset=utf-8,${encodeURIComponent(sampleCSV)}`

export function readExample(): Source {
  return parseCSV(sampleCSV, "tintas-fornecedor.csv", true)
}
