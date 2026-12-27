import { Dialog } from '@base-ui/react/dialog'
import { Check, X } from 'lucide-react'
import { useRef, type ReactNode, type RefObject } from 'react'
import { getApiErrorMessage } from '@/shared/lib/api-error'

export type Editor = 'username' | 'email' | 'bio' | 'privacy' | 'alerts' | 'badge'
export type Actions = { close: () => void; saved: (message: string) => void }

export const focus =
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-[#ffad19]'
export const sentence =
  'm-0 text-[31px] leading-[1.28] md:text-[46px] md:leading-[1.22] font-medium tracking-[-0.035em] text-[#9C8676] [overflow-wrap:anywhere]'
export const phrase =
  'text-[28px] md:text-[36px] leading-[1.18] font-medium tracking-[-0.035em] text-[#9C8676] [overflow-wrap:anywhere]'
export const bigInput =
  'w-full min-w-0 rounded-none border-0 border-b-[3px] border-[#331400] bg-[#FFF6D6] px-2 py-0.5 font-[inherit] tracking-[inherit] text-[#331400] placeholder:text-[#7A6253] focus:bg-[#FFF3C4]'
export const chip =
  'min-h-11 max-w-full rounded-full border-[1.5px] border-dashed border-[#331400] bg-white px-4 text-[15px] font-semibold [overflow-wrap:anywhere] hover:border-solid hover:bg-[#FFF3C4]'
export const card = 'rounded-[20px] border-2 border-[#331400] bg-white p-4'
export const helper = 'mt-2.5 text-[15px] text-[#7A6253] [overflow-wrap:anywhere]'

export function Word({
  children,
  label,
  onClick,
}: {
  children: ReactNode
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-haspopup="dialog"
      onClick={onClick}
      className={`inline min-h-11 min-w-0 max-w-full cursor-pointer text-balance border-b-[3px] border-dashed border-[#331400] bg-[linear-gradient(#FFD54A,#FFD54A)] bg-[length:100%_0] bg-left-bottom bg-no-repeat px-[0.08em] text-left align-baseline font-[inherit] tracking-[inherit] text-[#331400] transition-[background-size] duration-200 [overflow-wrap:anywhere] hover:bg-[length:100%_100%] motion-reduce:transition-none ${focus}`}
    >
      {children}
    </button>
  )
}

export function SettingsDialog({
  editor,
  close,
  opener,
  children,
}: {
  editor: Editor | null
  close: () => void
  opener: RefObject<HTMLElement | null>
  children: ReactNode
}) {
  const panel = useRef<HTMLDivElement>(null)
  return (
    <Dialog.Root
      modal
      open={editor !== null}
      onOpenChange={(next) => {
        if (!next) close()
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-[#331400]/45 motion-safe:animate-in motion-safe:fade-in motion-reduce:animate-none" />
        <Dialog.Popup
          ref={panel}
          aria-modal="true"
          aria-label={editor ?? 'Settings'}
          initialFocus={() =>
            panel.current?.querySelector<HTMLElement>('[data-initial]:not(:disabled), input:checked') ?? true
          }
          finalFocus={opener}
          className="settings-flow-dialog fixed inset-x-0 bottom-0 z-50 max-h-[94dvh] overflow-y-auto overscroll-contain rounded-t-[28px] border-t-2 border-[#331400] bg-white px-[22px] pt-2.5 pb-[max(28px,env(safe-area-inset-bottom))] text-[#331400] outline-none [color-scheme:light] motion-safe:animate-in motion-safe:duration-300 max-md:motion-safe:slide-in-from-bottom md:inset-x-auto md:top-[min(88px,9dvh)] md:bottom-auto md:left-1/2 md:max-h-[calc(100dvh-min(88px,9dvh)-24px)] md:w-[min(600px,calc(100%-48px))] md:-translate-x-1/2 md:rounded-[28px] md:border-2 md:px-8 md:pt-6 md:pb-8 md:shadow-[8px_8px_0_#331400] md:motion-safe:fade-in md:motion-safe:zoom-in-95 motion-reduce:animate-none"
        >
          <div
            aria-hidden="true"
            className="mx-auto mb-3.5 h-[5px] w-11 rounded-full bg-[#E4DCD5] md:hidden"
          />
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function EditorTitle({ children }: { children: ReactNode }) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3">
      <Dialog.Title className="text-xs font-bold uppercase tracking-[0.2em] text-[#7A6253]">
        {children}
      </Dialog.Title>
      <Dialog.Close
        aria-label="Close"
        className={`grid size-11 shrink-0 place-items-center rounded-full border-[1.5px] border-[#331400] hover:bg-[#FFF3C4] ${focus}`}
      >
        <X size={20} aria-hidden="true" />
      </Dialog.Close>
    </div>
  )
}

export function FormError({ error }: { error: unknown }) {
  return error ? (
    <p
      role="alert"
      className="mt-3 border-l-[3px] border-[#331400] bg-[#FFF6D6] px-3 py-2 text-sm font-medium [overflow-wrap:anywhere]"
    >
      {getApiErrorMessage(error)}
    </p>
  ) : null
}

export function Footer({
  cancel = 'Cancel',
  primary,
  pending = false,
  disabled = false,
}: {
  cancel?: string | null
  primary: ReactNode
  pending?: boolean
  disabled?: boolean
}) {
  return (
    <div className="mt-7 flex flex-wrap items-center justify-end gap-2">
      {cancel && (
        <Dialog.Close
          disabled={pending}
          className={`min-h-[54px] max-w-full px-4 text-base font-semibold underline decoration-[1.5px] underline-offset-[5px] [overflow-wrap:anywhere] ${focus}`}
        >
          {cancel}
        </Dialog.Close>
      )}
      <button
        type="submit"
        disabled={disabled || pending}
        aria-busy={pending}
        className={`inline-flex min-h-[54px] max-w-full min-w-[min(100%,145px)] items-center justify-center gap-2 rounded-full border-2 border-[#331400] bg-[#FFD54A] px-[26px] py-2 text-[17px] font-semibold shadow-[4px_4px_0_#331400] transition [overflow-wrap:anywhere] enabled:hover:shadow-[6px_6px_0_#331400] enabled:active:shadow-none disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none max-md:flex-1 motion-safe:enabled:hover:-translate-x-0.5 motion-safe:enabled:hover:-translate-y-0.5 motion-safe:enabled:active:translate-x-0.5 motion-safe:enabled:active:translate-y-0.5 motion-reduce:transition-none ${focus}`}
      >
        {pending ? 'Saving…' : primary}
      </button>
    </div>
  )
}

export function RadioTick({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-6 shrink-0 place-items-center rounded-full border-2 ${checked ? 'border-[#331400] bg-[#331400] text-[#FFD54A]' : 'border-[#E4DCD5]'}`}
    >
      {checked && <Check size={16} strokeWidth={3} />}
    </span>
  )
}