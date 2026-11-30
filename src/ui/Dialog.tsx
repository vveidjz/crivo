import type { ReactElement } from "react"
import { useLayoutEffect, useRef } from "react"
import type { DialogProps } from "#src/ui/types.ts"

export function Dialog({
  id,
  title,
  children,
  onDismiss,
}: DialogProps): ReactElement {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect((): (() => void) | undefined => {
    const dialog = ref.current
    if (!dialog) return
    dialog.showModal()
    return (): void => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      id={id}
      aria-labelledby={id + "-title"}
      onCancel={onDismiss}
    >
      <h2 id={id + "-title"}>{title}</h2>
      {children}
    </dialog>
  )
}
