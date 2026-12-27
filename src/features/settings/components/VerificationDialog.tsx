import { useRef, useState } from 'react'
import { FileText, Upload } from 'lucide-react'
import { VerificationIcon, VerificationSeal } from '@/shared/components/VerificationSeal'
import { useCreateBadgeRequest } from '../hooks/use-badges'
import { bigInput, EditorTitle, focus, Footer, FormError, phrase, type Actions } from './SettingsUI'

export type StampState = 'available' | 'pending' | 'verified' | 'rejected' | 'loading' | 'error'
const captions: Record<StampState, string> = {
  available: 'GET VERIFIED',
  pending: 'IN REVIEW',
  verified: 'VERIFIED',
  rejected: 'APPLY AGAIN',
  loading: 'CHECKING',
  error: 'TRY AGAIN',
}

export function VerificationStamp({ state, onClick }: { state: StampState; onClick: () => void }) {
  const caption = captions[state]
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      aria-label={'Verification badge, ' + caption.toLowerCase()}
      className={`absolute right-0 top-12 grid size-[112px] cursor-pointer place-items-center rounded-full motion-safe:transition-transform motion-safe:hover:scale-105 motion-safe:hover:-rotate-6 motion-safe:active:scale-95 md:size-[168px] ${focus}`}
    >
      <span className="absolute inset-0">
        <VerificationSeal
          caption={caption}
          pending={state === 'pending' || state === 'loading'}
          className="size-full"
        />
      </span>
    </button>
  )
}

export function VerificationDialog({
  username,
  state,
  close,
  saved,
  retry,
}: Actions & { username: string; state: StampState; retry: () => void }) {
  const [reason, setReason] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const picker = useRef<HTMLInputElement>(null)
  const create = useCreateBadgeRequest()
  const canApply = state === 'available' || state === 'rejected'
  const length = reason.trim().length
  const valid = length >= 10 && length <= 1000 && file && !fileError
  if (state === 'loading' || state === 'error')
    return (
      <>
        <EditorTitle>01 · Verification</EditorTitle>
        {state === 'loading' ? (
          <p role="status">Checking your badge…</p>
        ) : (
          <>
            <p role="alert">Couldn’t load verification status.</p>
            <button className={`mt-3 min-h-11 underline ${focus}`} onClick={retry}>
              Retry
            </button>
          </>
        )}
      </>
    )
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!canApply) return close()
        if (!valid || !file || create.isPending) return
        create.mutate(
          { reason: reason.trim(), idDocument: file },
          { onSuccess: () => saved('Badge requested') },
        )
      }}
    >
      <EditorTitle>01 · Verification</EditorTitle>
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex max-w-full items-center gap-2 rounded-full bg-[#FFF6D6] px-[18px] py-3">
          <span className="truncate text-[30px] leading-tight font-semibold tracking-tight">@{username}</span>
          <VerificationIcon label="Verified" className="size-7 shrink-0" />
        </span>
        <span className="text-sm text-[#7A6253]">
          {state === 'verified' ? 'Your badge is live.' : 'This is how your name will look.'}
        </span>
      </div>
      <h3 className={`mt-6 ${phrase}`}>
        <strong className="font-semibold text-[#331400]">
          {canApply ? "Prove it's really you." : state === 'verified' ? 'You’re verified.' : 'Request sent.'}
        </strong>
        {state === 'pending' && ' We’ll be in touch.'}
      </h3>
      {state === 'rejected' && (
        <p className="mt-3 text-[#7A6253]">Your previous request wasn’t approved. You can apply again.</p>
      )}
      {state !== 'verified' && (
        <ol className="mt-5">
          {['We look at your page', 'You hear back by email', 'The badge goes live'].map((text, i) => (
            <li
              key={text}
              className="grid grid-cols-[40px_1fr] items-center gap-3.5 border-t border-[#EFE9E3] py-3"
            >
              <span
                className={`grid size-9 place-items-center rounded-full border-2 border-[#331400] font-semibold ${i === 0 && state === 'pending' ? 'bg-[#FFD54A]' : ''}`}
              >
                {i + 1}
              </span>
              {text}
            </li>
          ))}
        </ol>
      )}
      {canApply && (
        <>
          <label className="mt-4 block text-sm font-semibold">
            Why should you be verified?
            <textarea
              rows={2}
              maxLength={1000}
              data-initial
              disabled={create.isPending}
              value={reason}
              onChange={(e) => {
                create.reset()
                setReason(e.target.value)
              }}
              placeholder="Tell us in at least 10 characters"
              className={`${bigInput} ${focus} mt-2 block resize-none text-base font-normal`}
            />
          </label>
          <p className="mt-1 text-right text-xs text-[#7A6253]">{length} / 1000</p>
          <p id="badge-id-label" className="mt-2 text-sm font-semibold">
            Government ID or business certificate
          </p>
          <input
            type="file"
            ref={picker}
            hidden
            accept="image/*,application/pdf"
            aria-labelledby="badge-id-label"
            onChange={(e) => {
              const next = e.target.files?.[0]
              e.target.value = ''
              if (!next) return
              create.reset()
              const message =
                !next.type.startsWith('image/') && next.type !== 'application/pdf'
                  ? 'Please upload an image or PDF.'
                  : next.size > 5 * 1024 * 1024
                    ? 'File must be 5 MB or smaller.'
                    : ''
              setFileError(message)
              setFile(message ? null : next)
            }}
          />
          <button
            type="button"
            disabled={create.isPending}
            aria-describedby="badge-id-label"
            onClick={() => picker.current?.click()}
            className={`mt-2 flex min-h-12 w-full items-center gap-2 rounded-2xl border-[1.5px] border-dashed border-[#331400] px-3 py-2 text-left text-sm hover:bg-[#FFF3C4] ${focus}`}
          >
            {file ? <FileText className="shrink-0" size={19} /> : <Upload className="shrink-0" size={19} />}
            <span className="truncate">{file?.name || 'Choose an image or PDF · 5 MB max'}</span>
          </button>
          {fileError && (
            <p className="mt-2 text-sm" role="alert">
              {fileError}
            </p>
          )}
          <FormError error={create.error} />
        </>
      )}
      <Footer
        cancel={canApply ? 'Not now' : null}
        primary={canApply ? 'Send request' : 'Got it'}
        disabled={canApply && !valid}
        pending={create.isPending}
      />
    </form>
  )
}