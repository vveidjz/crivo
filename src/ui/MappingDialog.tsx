import type { ReactElement } from "react"
import { useState } from "react"
import { productLabels } from "#src/catalog/products.ts"
import {
  fields,
  isOptionalField,
  mappingError,
  suggest,
} from "#src/import/mapping.ts"
import type { Columns } from "#src/import/types.ts"
import { Dialog } from "#src/ui/Dialog.tsx"
import type { MappingDialogProps } from "#src/ui/types.ts"

export function MappingDialog({
  source,
  onApply,
  onDismiss,
}: MappingDialogProps): ReactElement {
  const [columns, setColumns] = useState((): Columns => suggest(source.headers))
  const issue = mappingError(source.headers, columns)
  return (
    <Dialog id="mapper" title="Mapear colunas" onDismiss={onDismiss}>
      <form
        onSubmit={(event): void => {
          event.preventDefault()
          if (!issue) onApply(columns)
        }}
      >
        <p id="mapSource" className="summary">
          {source.fileName} · {source.rows.length}{" "}
          {source.rows.length === 1 ? "produto" : "produtos"}
        </p>
        <p className="summary">
          Associe cada campo à coluna do CSV usando os valores da primeira
          linha.
        </p>
        <div id="mapFields">
          {fields.map((field): ReactElement => {
            const optional = isOptionalField(field)
            return (
              <div className="mapRow" key={field}>
                <label htmlFor={"column-" + field}>
                  {productLabels[field]}
                  <small className="muted">
                    {optional ? "Opcional" : "Obrigatório"}
                  </small>
                </label>
                <select
                  id={"column-" + field}
                  value={columns[field]}
                  onChange={(event): void =>
                    setColumns({
                      ...columns,
                      [field]: Number(event.target.value),
                    })
                  }
                >
                  <option value={-1}>
                    {optional ? "Ignorar campo" : "Selecionar coluna"}
                  </option>
                  {source.headers.map(
                    (name, index): ReactElement => (
                      <option key={name} value={index}>
                        {name} · {source.rows[0][index] || "(vazio)"}
                      </option>
                    ),
                  )}
                </select>
              </div>
            )
          })}
        </div>
        <p className="summary" role="status">
          {issue || "Os três campos obrigatórios estão associados."}
        </p>
        <div className="actions">
          <button className="btn" type="button" onClick={onDismiss}>
            Cancelar
          </button>
          <button type="submit" className="btn primary" disabled={!!issue}>
            Revisar lote
          </button>
        </div>
      </form>
    </Dialog>
  )
}
