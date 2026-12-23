import { Dialog } from '@base-ui/react/dialog'
import { Check, CircleAlert, X } from 'lucide-react'
import { useId, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'

import { useUpdateLink, type Link } from '@/features/links'
import { WHATSAPP_PHONE_FORMAT_ERROR } from '@/features/onboarding/data'
import { Input } from '@/shared/components/ui/input'
import { getApiErrorMessage } from '@/shared/lib/api-error'
import { toast } from '@/shared/lib/toast'
import { EditLinkPreview } from './EditLinkPreview'
import { editLinkUrl } from './editLinkUrl'
import './edit-link.css'

interface EditLinkDialogProps {
  link: Link
  trigger: HTMLButtonElement
  onClosed: () => void
}

// Keep the header fixed and move only the form when the software keyboard
// reduces or pans the visual viewport (notably on iOS).
function useEditorViewport() {
  const viewport = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const visual = window.visualViewport
    let frame = 0
    function fit() {
      const container = viewport.current
      if (!container) return
      if (visual && visual.scale === 1) {
        container.style.height = `${visual.height}px`
        container.style.top = `${visual.offsetTop}px`
      }
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const input = document.activeElement
        if (!(input instanceof HTMLInputElement) || !container?.contains(input) || !input.form) return
        const rect = input.getBoundingClientRect()
        const pane = input.form.getBoundingClientRect()
        if (rect.bottom > pane.bottom - 14) input.form.scrollTop += rect.bottom - pane.bottom + 16
        else if (rect.top < pane.top + 12) input.form.scrollTop += rect.top - pane.top - 14
      })
    }
    fit()
    visual?.addEventListener('resize', fit)
    visual?.addEventListener('scroll', fit)
    window.addEventListener('resize', fit)
    document.addEventListener('focusin', fit)
    return () => {
      cancelAnimationFrame(frame)
      visual?.removeEventListener('resize', fit)
      visual?.removeEventListener('scroll', fit)
      window.removeEventListener('resize', fit)
      document.removeEventListener('focusin', fit)
    }
  }, [])
  return viewport
}

export function EditLinkDialog({ link, trigger, onClosed }: EditLinkDialogProps) {
  const editor = useMemo(() => editLinkUrl(link), [link])
  const [open, setOpen] = useState(true)
  const [title, setTitle] = useState(link.title)
  const [value, setValue] = useState(editor.value)
  const [prefix, setPrefix] = useState(editor.prefix)
  const [revision, setRevision] = useState(0)
  const update = useUpdateLink()
  const labelRef = useRef<HTMLInputElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const viewport = useEditorViewport()
  const drag = useRef<{ id: number; start: number } | null>(null)
  const id = useId()
  const url = editor.resolve(value.trim(), prefix)
  const ready = !!title.trim() && !!url && !update.isPending && open

  function changeLink(text: string) {
    if (update.isPending) return
    const scheme = text.trim().match(/^https?:\/\//i)?.[0]
    if (editor.mode === 'url' && scheme) setPrefix(scheme)
    setValue(editor.normalize(text))
    setRevision((n) => n + 1)
  }

  function save() {
    if (!ready || !url) return
    update.mutate(
      { id: link.id, payload: { title: title.trim(), url, platform: link.platform } },
      {
        onSuccess: () => {
          setOpen(false)
          toast.success('Saved')
        },
        onError: (error) => toast.error('Could not update link', { description: getApiErrorMessage(error) }),
      },
    )
  }

  function dragSheet(event: PointerEvent<HTMLElement>) {
    if (drag.current?.id !== event.pointerId) return
    const sheet = event.currentTarget.parentElement
    const distance = Math.max(0, event.clientY - drag.current.start)
    if (event.type === 'pointermove') {
      sheet?.style.setProperty('--drag', `${distance}px`)
      return
    }
    drag.current = null
    if (event.type === 'pointerup' && distance > 65 && window.innerWidth < 640 && !update.isPending) {
      setOpen(false)
    } else {
      sheet?.style.removeProperty('--drag')
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!update.isPending) setOpen(next)
      }}
      onOpenChangeComplete={(next) => {
        if (!next) onClosed()
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="ab-edit-backdrop" />
        <Dialog.Viewport className="ab-edit-viewport" ref={viewport}>
          <Dialog.Popup
            className="ab-edit-link"
            initialFocus={headingRef}
            finalFocus={() => trigger}
            aria-modal="true"
          >
            <header
              onPointerDown={(event) => {
                if (
                  window.innerWidth >= 640 ||
                  !event.isPrimary ||
                  event.button !== 0 ||
                  (event.target as Element).closest('button')
                )
                  return
                drag.current = { id: event.pointerId, start: event.clientY }
                event.currentTarget.setPointerCapture(event.pointerId)
              }}
              onPointerMove={dragSheet}
              onPointerUp={dragSheet}
              onPointerCancel={dragSheet}
            >
              <div className="edit-grip" aria-hidden="true" />
              <div className="edit-heading">
                <Dialog.Title ref={headingRef} tabIndex={-1}>
                  Edit link
                </Dialog.Title>
                <Dialog.Close className="edit-close" aria-label="Close" disabled={update.isPending}>
                  <X aria-hidden="true" />
                </Dialog.Close>
              </div>
            </header>

            <form
              noValidate
              autoComplete="off"
              aria-busy={update.isPending}
              onSubmit={(event) => {
                event.preventDefault()
                save()
              }}
            >
              <EditLinkPreview
                link={{ ...link, title: title.trim(), url: url ?? link.url }}
                revision={revision}
              />
              <div className="edit-field">
                <label htmlFor={id + '-label'}>Label</label>
                <div className="edit-box">
                  <Input
                    id={id + '-label'}
                    ref={labelRef}
                    required
                    value={title}
                    readOnly={update.isPending}
                    enterKeyHint="done"
                    aria-invalid={!title.trim()}
                    onChange={(event) => {
                      setTitle(event.target.value)
                      setRevision((n) => n + 1)
                    }}
                  />
                </div>
              </div>
              <div className="edit-field">
                <label id={id + '-link-label'} htmlFor={id + '-link'}>
                  Link
                </label>
                <label className="edit-box edit-address" htmlFor={id + '-link'}>
                  <span id={id + '-prefix'}>{prefix}</span>
                  <Input
                    id={id + '-link'}
                    value={value}
                    required
                    readOnly={update.isPending}
                    aria-labelledby={id + '-link-label'}
                    aria-describedby={id + '-prefix ' + id + '-status'}
                    aria-invalid={!url}
                    inputMode={editor.mode}
                    enterKeyHint="done"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    onChange={(event) => changeLink(event.target.value)}
                    onPaste={(event) => {
                      const text = event.clipboardData.getData('text').trim()
                      if (
                        text &&
                        (/^(@|https?:\/\/|www\.|[\w.-]+\.[a-z]+[/?#])/i.test(text) || editor.mode === 'tel')
                      ) {
                        event.preventDefault()
                        changeLink(text)
                      }
                    }}
                  />
                </label>
                <span
                  className="edit-status"
                  id={id + '-status'}
                  role="status"
                  aria-atomic="true"
                  data-valid={!!url}
                >
                  {url ? <Check size={14} /> : <CircleAlert size={14} />}
                  {url ? 'Looks good' : 'Check this'}
                  {!url && editor.mode === 'tel' && (
                    <span className="sr-only">{WHATSAPP_PHONE_FORMAT_ERROR}</span>
                  )}
                </span>
              </div>
              <div className="edit-actions">
                <button type="submit" className="edit-save" disabled={!ready}>
                  <Check size={20} aria-hidden="true" />
                  {update.isPending ? 'Saving…' : 'Save'}
                  <kbd aria-hidden="true">Enter</kbd>
                </button>
                <Dialog.Close className="edit-cancel" disabled={update.isPending}>
                  Cancel <kbd aria-hidden="true">Esc</kbd>
                </Dialog.Close>
              </div>
            </form>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
