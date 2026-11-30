import type { Product } from "#src/catalog/types.ts"

export type Source = {
  fileName: string
  example: boolean
  headers: string[]
  rows: string[][]
}

export type Field = keyof Product

export type Columns = Record<Field, number>
