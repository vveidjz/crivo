import {
  issuesFor,
  maxProducts,
  requiredFields,
} from "#src/catalog/products.ts"
import type {
  Catalog,
  Product,
  RestoreResult,
  SaveResult,
} from "#src/catalog/types.ts"

const catalogKey = "crivo.catalog.v1"

function readStoredProduct(item: unknown): unknown {
  if (!item || typeof item !== "object" || "name" in item) return item
  const legacy = item as Record<string, unknown>
  return {
    sku: legacy.sku,
    name: legacy.nome,
    price: legacy.preco,
    category: legacy.categoria,
    color: legacy.cor,
  }
}

function isProduct(item: unknown): item is Product {
  if (!item || typeof item !== "object") return false
  const row = item as Record<string, unknown>
  return (
    requiredFields.every((key): boolean => typeof row[key] === "string") &&
    ["category", "color"].every(
      (key): boolean => row[key] === undefined || typeof row[key] === "string",
    )
  )
}

export function restoreCatalog(): RestoreResult {
  let raw: string | null
  try {
    raw = localStorage.getItem(catalogKey)
  } catch {
    return {
      catalog: null,
      error: "Armazenamento indisponível. Você ainda pode revisar o lote.",
    }
  }
  if (raw === null) return { catalog: null, error: "" }
  try {
    const saved = JSON.parse(raw)
    if (Array.isArray(saved?.items))
      saved.items = saved.items.map(readStoredProduct)
    if (
      typeof saved.fileName === "string" &&
      saved.fileName.trim() &&
      typeof saved.example === "boolean" &&
      Array.isArray(saved.items) &&
      saved.items.length > 0 &&
      saved.items.length <= maxProducts &&
      saved.items.every(isProduct) &&
      issuesFor(saved.items).every((issues): boolean => !issues.length)
    ) {
      return { catalog: saved, error: "" }
    }
  } catch {
    /* Invalid stored data stays intact until the user confirms a replacement. */
  }
  return {
    catalog: null,
    error:
      "Não foi possível ler o catálogo salvo. Abra o CSV de origem para recuperar os produtos.",
  }
}

export function saveCatalog(
  catalog: Catalog,
  confirmReplacement: () => boolean,
): SaveResult {
  try {
    const previous = localStorage.getItem(catalogKey)
    if (previous !== null && !confirmReplacement()) return "cancelled"
    if (localStorage.getItem(catalogKey) !== previous) return "changed"
    localStorage.setItem(catalogKey, JSON.stringify(catalog))
    return "saved"
  } catch {
    return "unavailable"
  }
}

export function watchCatalog(onChange: () => void): () => void {
  function handleStorage(event: StorageEvent): void {
    if (
      event.storageArea === localStorage &&
      (event.key === catalogKey || event.key === null)
    )
      onChange()
  }

  window.addEventListener("storage", handleStorage)
  return (): void => window.removeEventListener("storage", handleStorage)
}
