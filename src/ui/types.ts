import type { ReactNode } from "react"
import type { Product } from "#src/catalog/types.ts"
import type { Columns, Source } from "#src/import/types.ts"

export type DialogProps = {
  id: string
  title: string
  children: ReactNode
  onDismiss: () => void
}

export type EditDialogProps = {
  item: Product
  issues: string[]
  onSave: (item: Product) => void
  onDismiss: () => void
}

export type MappingDialogProps = {
  source: Source
  onApply: (columns: Columns) => void
  onDismiss: () => void
}

export type PreviewProps = { items: Product[]; issues: string[][] }

export type ReviewProps = PreviewProps & {
  onlyIssues: boolean
  saved: boolean
  onEdit: (index: number) => void
}

export type SwatchProps = { item: Product; className: string }
