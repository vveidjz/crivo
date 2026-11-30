import type { ReactElement } from "react"
import { useEffect, useRef, useState } from "react"
import { issuesFor } from "#src/catalog/products.ts"
import {
  restoreCatalog,
  saveCatalog,
  watchCatalog,
} from "#src/catalog/storage.ts"
import type { Product } from "#src/catalog/types.ts"
import { readFile } from "#src/import/csv.ts"
import { readExample, sampleUrl } from "#src/import/example.ts"
import { mapCatalog, needsMapping, suggest } from "#src/import/mapping.ts"
import type { Columns, Source } from "#src/import/types.ts"
import { EditDialog } from "#src/ui/EditDialog.tsx"
import { MappingDialog } from "#src/ui/MappingDialog.tsx"
import { Preview, Review } from "#src/ui/Products.tsx"

export function App(): ReactElement {
  const [initial] = useState(restoreCatalog)
  const [catalog, setCatalog] = useState(initial.catalog)
  const [saved, setSaved] = useState(initial.catalog !== null)
  const [editing, setEditing] = useState<number | null>(null)
  const [reviewing, setReviewing] = useState(initial.catalog === null)
  const [onlyIssues, setOnlyIssues] = useState(false)
  const previewButton = useRef<HTMLButtonElement>(null)
  const pageHeading = useRef<HTMLHeadingElement>(null)
  const reviewHeading = useRef<HTMLHeadingElement>(null)
  const filterInput = useRef<HTMLInputElement>(null)
  const [source, setSource] = useState<Source | null>((): Source | null =>
    initial.catalog === null &&
    new URLSearchParams(location.search).get("exemplo") === "fornecedor"
      ? readExample()
      : null,
  )
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState(initial.error)
  const request = useRef(0)
  const fileInput = useRef<HTMLInputElement>(null)
  const issues = issuesFor(catalog?.items ?? [])
  const pending = issues.filter((list): boolean => list.length > 0).length

  const hasCatalog = catalog !== null
  useEffect((): (() => void) | undefined => {
    if (!hasCatalog) return
    return watchCatalog((): void => {
      if (!saved) {
        setError(
          "O catálogo salvo mudou em outra aba. Seu lote continua em revisão.",
        )
        return
      }
      const next = restoreCatalog()
      setCatalog(next.catalog)
      setSaved(next.catalog !== null)
      setError(next.error)
    })
  }, [hasCatalog, saved])

  function startReview(next: Source, columns: Columns): void {
    if (
      dirty &&
      !window.confirm(
        "Substituir o lote em revisão e suas alterações pelo novo arquivo?",
      )
    )
      return
    setSource(null)
    setDirty(false)
    setSaved(false)
    setCatalog(mapCatalog(next, columns))
    setOnlyIssues(false)
    setReviewing(true)
    setEditing(null)
    setError("")
    requestAnimationFrame((): void => reviewHeading.current?.focus())
  }

  function goHome(): void {
    if (
      dirty &&
      !window.confirm("Descartar as correções deste lote e voltar ao início?")
    )
      return
    request.current++
    setCatalog(null)
    setSource(null)
    setEditing(null)
    setDirty(false)
    setError("")
    const url = new URL(window.location.href)
    if (url.searchParams.has("exemplo")) {
      url.searchParams.delete("exemplo")
      window.history.replaceState(window.history.state, "", url)
    }
    requestAnimationFrame((): void => pageHeading.current?.focus())
  }

  async function openFile(file: File): Promise<void> {
    const id = ++request.current
    try {
      const next = await readFile(file)
      if (id !== request.current) return
      if (needsMapping(next)) setSource(next)
      else startReview(next, suggest(next.headers))
    } catch (reason) {
      if (id === request.current)
        setError(
          reason instanceof Error
            ? reason.message
            : "Não foi possível abrir o arquivo.",
        )
    }
  }

  function saveCorrection(item: Product): void {
    if (!catalog) return
    const updated = catalog.items.map(
      (previous, index): Product => (index === editing ? item : previous),
    )
    const rowDisappears =
      editing !== null && onlyIssues && !issuesFor(updated)[editing].length
    setCatalog({ ...catalog, items: updated })
    setDirty(true)
    setEditing(null)
    if (rowDisappears)
      requestAnimationFrame((): void => filterInput.current?.focus())
  }

  function confirmBatch(): void {
    if (!catalog || saved || pending) return
    request.current++
    const result = saveCatalog(catalog, (): boolean =>
      window.confirm(
        `Substituir o catálogo salvo neste navegador pelo lote de ${catalog.fileName}?`,
      ),
    )
    if (result === "cancelled") return
    if (result === "changed") {
      setError(
        "O catálogo salvo mudou em outra aba. Confirme novamente para substituir a versão atual.",
      )
      return
    }
    if (result === "unavailable") {
      setError(
        "Não foi possível salvar. Mantenha a aba aberta, confira o espaço e as permissões do navegador e tente novamente.",
      )
      return
    }
    setSaved(true)
    setDirty(false)
    setReviewing(false)
    setError("")
    requestAnimationFrame((): void => previewButton.current?.focus())
  }

  const actions = (
    <div className="actions">
      <button
        type="button"
        className={catalog ? "link" : "btn primary"}
        onClick={(): void => {
          request.current++
          setSource(readExample())
        }}
      >
        {catalog ? "Testar mapeamento" : "Testar com exemplo"}
      </button>

      <button
        type="button"
        className="btn"
        onClick={(): void => fileInput.current?.click()}
      >
        {catalog ? "Abrir CSV" : "Importar meu CSV"}
      </button>
      <a className="link" href={sampleUrl} download="tintas-exemplo.csv">
        Baixar CSV de exemplo
      </a>
    </div>
  )
  return (
    <>
      <header>
        <div className="wrap bar">
          <button
            type="button"
            className="brand"
            aria-label="Crivo, voltar ao início"
            onClick={goHome}
          >
            <span className="mark" aria-hidden="true" />
            Crivo
          </button>
          <small>Importador de catálogo</small>
        </div>
      </header>
      <main className="wrap">
        <section className={catalog ? "hero" : "hero hero-welcome"}>
          <div>
            <h1 ref={pageHeading} tabIndex={-1}>
              {catalog ? "Importar catálogo" : "Importe e revise seu catálogo"}
            </h1>
            <p>
              {catalog
                ? "Confira os dados do seu CSV e veja como os produtos aparecem no catálogo."
                : "Carregue um CSV, associe as colunas e corrija os produtos antes de confirmar o lote."}
            </p>
            {!catalog && actions}
          </div>
          <div className="deck" aria-hidden="true">
            <i className="chip" />
            <i className="chip" />
            <i className="chip" />
            <i className="chip" />
          </div>
        </section>
        <input
          hidden
          aria-label="Arquivo CSV"
          type="file"
          accept=".csv,text/csv"
          ref={fileInput}
          onChange={(event): void => {
            const file = event.target.files?.[0]
            event.target.value = ""
            if (file) void openFile(file)
          }}
        />
        {error && (
          <p className="notice" role="alert">
            {error}
          </p>
        )}
        {catalog && (
          <section className="workspace" aria-label="Área de importação">
            <div className="filebar">
              <div className="row">
                <span className="filetag">CSV</span>
                <div className="fileinfo">
                  <b className="filename">{catalog.fileName}</b>
                  <span className="soft">
                    {saved
                      ? "Catálogo salvo neste navegador"
                      : catalog.example
                        ? "Lote de exemplo · Dados fictícios"
                        : "Arquivo local · Em revisão"}
                  </span>
                </div>
              </div>
              {actions}
            </div>
            <nav aria-label="Visualizações">
              <button
                type="button"
                aria-pressed={reviewing}
                onClick={(): void => setReviewing(true)}
              >
                Revisão do lote
              </button>
              <button
                type="button"
                ref={previewButton}
                aria-pressed={!reviewing}
                onClick={(): void => setReviewing(false)}
              >
                {saved ? "Catálogo salvo" : "Prévia do catálogo"}
              </button>
            </nav>
            <div className="content">
              <div className="toolbar">
                <div>
                  <h2 ref={reviewHeading} tabIndex={-1}>
                    {reviewing
                      ? "Produtos do arquivo"
                      : saved
                        ? "Catálogo confirmado"
                        : "Prévia do catálogo"}
                  </h2>
                  <p className="summary" role="status">
                    {catalog.items.length} no lote ·{" "}
                    {catalog.items.length - pending} prontos · {pending} com
                    pendência
                  </p>
                </div>
                {reviewing && (
                  <label className="filter">
                    <input
                      ref={filterInput}
                      type="checkbox"
                      checked={onlyIssues}
                      onChange={(event): void =>
                        setOnlyIssues(event.target.checked)
                      }
                    />
                    Só com pendências
                  </label>
                )}
              </div>
              {reviewing ? (
                <Review
                  items={catalog.items}
                  issues={issues}
                  onlyIssues={onlyIssues}
                  saved={saved}
                  onEdit={(index): void => {
                    request.current++
                    setEditing(index)
                  }}
                />
              ) : (
                <Preview items={catalog.items} issues={issues} />
              )}
              <div className="bottom">
                <p>
                  {saved
                    ? "Você pode fechar a aba. Seu catálogo estará aqui quando voltar."
                    : pending
                      ? "Corrija as pendências para confirmar o lote."
                      : "Ao confirmar, o catálogo será salvo neste navegador."}
                </p>
                <button
                  type="button"
                  className="btn primary"
                  onClick={confirmBatch}
                  disabled={saved || pending > 0}
                >
                  {saved ? "Lote confirmado" : "Confirmar lote"}
                </button>
              </div>
            </div>
          </section>
        )}
      </main>
      {source && (
        <MappingDialog
          source={source}
          onApply={(columns): void => startReview(source, columns)}
          onDismiss={(): void => setSource(null)}
        />
      )}
      {catalog && editing !== null && (
        <EditDialog
          item={catalog.items[editing]}
          issues={issues[editing]}
          onSave={saveCorrection}
          onDismiss={(): void => setEditing(null)}
        />
      )}
    </>
  )
}
