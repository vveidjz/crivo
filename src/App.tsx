import { useRef, useState } from "react"
import { issuesFor, type Product } from "#src/catalog/products.ts"
import { catalogKey, restore } from "#src/catalog/storage.ts"
import { readFile, type Source } from "#src/import/csv.ts"
import { readExample, sampleUrl } from "#src/import/example.ts"
import {
  type Columns,
  mapCatalog,
  needsMapping,
  suggest,
} from "#src/import/mapping.ts"
import { EditDialog } from "#src/ui/EditDialog.tsx"
import { MappingDialog } from "#src/ui/MappingDialog.tsx"
import { Preview, Review } from "#src/ui/Products.tsx"

export function App() {
  const [initial] = useState(restore)
  const [catalog, setCatalog] = useState(initial.catalog)
  const [saved, setSaved] = useState(initial.catalog !== null)
  const [editing, setEditing] = useState<number | null>(null)
  const [reviewing, setReviewing] = useState(initial.catalog === null)
  const [onlyIssues, setOnlyIssues] = useState(false)
  const previewButton = useRef<HTMLButtonElement>(null)
  const pageHeading = useRef<HTMLHeadingElement>(null)
  const reviewHeading = useRef<HTMLHeadingElement>(null)
  const filterInput = useRef<HTMLInputElement>(null)
  const [source, setSource] = useState<Source | null>(() =>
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
  const pending = issues.filter((list) => list.length).length
  function startReview(next: Source, columns: Columns) {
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
    requestAnimationFrame(() => reviewHeading.current?.focus())
  }

  function goHome() {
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
    requestAnimationFrame(() => pageHeading.current?.focus())
  }

  async function openFile(file: File) {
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

  function saveCorrection(item: Product) {
    if (!catalog) return
    const updated = catalog.items.map((previous, index) =>
      index === editing ? item : previous,
    )
    const rowDisappears =
      editing !== null && onlyIssues && !issuesFor(updated)[editing].length
    setCatalog({ ...catalog, items: updated })
    setDirty(true)
    setEditing(null)
    if (rowDisappears) requestAnimationFrame(() => filterInput.current?.focus())
  }
  function confirmBatch() {
    if (!catalog || saved || pending) return
    request.current++
    try {
      const previous = localStorage.getItem(catalogKey)
      if (
        previous !== null &&
        !window.confirm(
          "Substituir o catálogo salvo neste navegador pelo lote de " +
            catalog.fileName +
            "?",
        )
      )
        return
      if (localStorage.getItem(catalogKey) !== previous) {
        setError(
          "O catálogo salvo mudou em outra aba. Confirme novamente para substituir a versão atual.",
        )
        return
      }
      localStorage.setItem(catalogKey, JSON.stringify(catalog))
    } catch {
      setError(
        "Não foi possível salvar. Mantenha a aba aberta, confira o espaço e as permissões do navegador e tente novamente.",
      )
      return
    }
    setSaved(true)
    setDirty(false)
    setReviewing(false)
    setError("")
    requestAnimationFrame(() => previewButton.current?.focus())
  }
  const actions = (
    <div className="actions">
      <button
        type="button"
        className={catalog ? "link" : "btn primary"}
        onClick={() => {
          request.current++
          setSource(readExample())
        }}
      >
        {catalog ? "Testar mapeamento" : "Testar com exemplo"}
      </button>

      <button
        type="button"
        className="btn"
        onClick={() => fileInput.current?.click()}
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
          onChange={(event) => {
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
                onClick={() => setReviewing(true)}
              >
                Revisão do lote
              </button>
              <button
                type="button"
                ref={previewButton}
                aria-pressed={!reviewing}
                onClick={() => setReviewing(false)}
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
                      onChange={(event) => setOnlyIssues(event.target.checked)}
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
                  onEdit={(index) => {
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
          onApply={(columns) => startReview(source, columns)}
          onDismiss={() => setSource(null)}
        />
      )}
      {catalog && editing !== null && (
        <EditDialog
          item={catalog.items[editing]}
          issues={issues[editing]}
          onSave={saveCorrection}
          onDismiss={() => setEditing(null)}
        />
      )}
    </>
  )
}
