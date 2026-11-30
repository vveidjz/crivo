export type Product = {
  sku: string
  name: string
  price: string
  category?: string
  color?: string
}

export type Catalog = { fileName: string; example: boolean; items: Product[] }

export type RestoreResult = { catalog: Catalog | null; error: string }

export type SaveResult = "saved" | "changed" | "cancelled" | "unavailable"
