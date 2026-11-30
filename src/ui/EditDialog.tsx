import type { FormEvent, ReactElement } from "react"
import { validPrice } from "#src/catalog/price.ts"
import { productLabels } from "#src/catalog/products.ts"
import { Dialog } from "#src/ui/Dialog.tsx"
import type { EditDialogProps } from "#src/ui/types.ts"

const editableFields = ["name", "sku", "price"] as const

export function EditDialog({
  item,
  issues,
  onSave,
  onDismiss,
}: EditDialogProps): ReactElement {
  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    const form = event.currentTarget
    const next = { ...item }
    for (const key of editableFields) {
      const input = form.elements.namedItem(key) as HTMLInputElement
      const value = input.value.trim()
      if (!value || (key === "price" && !validPrice(value))) {
        input.setCustomValidity(
          key === "price"
            ? "Informe um valor positivo com até duas casas decimais."
            : "Preencha este campo.",
        )
        input.reportValidity()
        return
      }
      next[key] = value
    }
    onSave(next)
  }
  return (
    <Dialog id="editor" title="Editar produto" onDismiss={onDismiss}>
      <form onSubmit={submit}>
        <p className="summary">
          {issues.join(" · ") || "Ajuste os dados deste produto."}
        </p>
        {editableFields.map(
          (key): ReactElement => (
            <label key={key}>
              {key === "price" ? "Preço em reais" : productLabels[key]}
              <input
                name={key}
                defaultValue={item[key]}
                required
                inputMode={key === "price" ? "decimal" : "text"}
                aria-describedby={key === "price" ? "priceHelp" : undefined}
                onInput={(event): void =>
                  event.currentTarget.setCustomValidity("")
                }
              />
            </label>
          ),
        )}
        <small id="priceHelp">Exemplo: 189,90</small>
        <div className="actions">
          <button type="button" className="btn" onClick={onDismiss}>
            Cancelar
          </button>
          <button type="submit" className="btn primary">
            Salvar correção
          </button>
        </div>
      </form>
    </Dialog>
  )
}
