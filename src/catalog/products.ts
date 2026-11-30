import { validPrice } from "#src/catalog/price.ts"
import type { Product } from "#src/catalog/types.ts"

export const maxProducts = 200
export const requiredFields = ["sku", "name", "price"] as const

export const productLabels: Record<keyof Product, string> = {
  sku: "SKU",
  name: "Nome",
  price: "Preço",
  category: "Categoria",
  color: "Cor",
}

export function issuesFor(items: Product[]): string[][] {
  const counts = new Map<string, number>()
  for (const item of items) {
    const key = item.sku.trim().toUpperCase()
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return items.map((item): string[] => {
    const issues: string[] = []
    if (!item.name.trim()) issues.push("Informe o nome")
    if (!item.sku.trim()) issues.push("Informe o SKU")
    else if ((counts.get(item.sku.trim().toUpperCase()) ?? 0) > 1)
      issues.push("SKU repetido")
    if (!validPrice(item.price)) issues.push("Revise o preço")
    return issues
  })
}
