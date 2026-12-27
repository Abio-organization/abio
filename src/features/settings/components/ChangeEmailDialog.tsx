import { useState } from 'react'
import { ArrowRight, Mail } from 'lucide-react'
import type { User } from '@/features/auth/types'
import { useUpdateProfile } from '@/features/profile/hooks/use-profile'
import { useUpdateAccountEmail } from '../hooks/use-account-settings'
import { bigInput, EditorTitle, focus, Footer, FormError, phrase, type Actions } from './SettingsUI'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function ChangeEmailDialog({ user, saved }: Actions & { user: User }) {
  const [email, setEmail] = useState(user.email)
  const update = useUpdateAccountEmail()
  const visibility = useUpdateProfile()
  const address = email.trim()
  const changed = address.toLowerCase() !== user.email.toLowerCase()
  const valid = EMAIL_REGEX.test(address) && changed
  const busy = update.isPending || visibility.isPending
  const show = user.profile?.showEmail === true

  // The account API sends a verification link and updates the address immediately.
  // TODO: only render code entry if the backend adds a code-confirmation flow.
  if (update.isSuccess)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault()
          saved('Email updated')
        }}
      >
        <EditorTitle>01 · Email · Step 2 of 2</EditorTitle>
        <Mail className="mb-4 size-12 rounded-full bg-[#FFD54A] p-2.5" aria-hidden="true" />
        <p role="status" tabIndex={-1} ref={(node) => node?.focus()} className={phrase}>
          <strong className="font-semibold text-[#331400]">Check your inbox.</strong> We sent a verification
          link to <span className="text-[#331400]">{address}</span>.
        </p>
        <p className="mt-4 text-[#7A6253]">Open the link in your email to verify this address.</p>
        <Footer cancel={null} primary="Done" />
      </form>
    )
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (!valid || busy) return
        update.mutate(address)
      }}
    >
      <EditorTitle>01 · Email · Step 1 of 2</EditorTitle>
      <label className={`block ${phrase}`}>
        Reach me at
        <input
          type="email"
          autoComplete="email"
          aria-label="Email address"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          data-initial
          disabled={busy}
          onChange={(e) => {
            update.reset()
            setEmail(e.target.value)
          }}
          className={`${bigInput} ${focus} mt-3 block`}
        />
      </label>
      {changed && address && !valid && <p className="mt-3 text-sm">Enter a valid email address.</p>}
      <FormError error={update.error} />
      <div className="mt-5 flex gap-3 rounded-[20px] border-[1.5px] border-dashed border-[#331400] p-4 text-[15px] text-[#7A6253]">
        <Mail aria-hidden="true" className="size-5 shrink-0 text-[#331400]" />
        <p className="min-w-0 [overflow-wrap:anywhere]">
          We’ll replace <strong className="text-[#331400]">{user.email}</strong> and send a verification link
          to your new address.
        </p>
      </div>
      {user.profile && (
        <div className="mt-4 flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <p id="email-visibility" className="text-[15px] font-semibold">
              Show email on profile
            </p>
            <p id="email-help" className="mt-1 text-sm text-[#7A6253]">
              {changed
                ? 'Finish changing your address before adjusting visibility.'
                : 'Visitors can tap Email to start a draft. This switch saves immediately.'}
            </p>
          </div>
          <button
            role="switch"
            type="button"
            aria-checked={show}
            aria-labelledby="email-visibility"
            aria-describedby="email-help"
            aria-busy={visibility.isPending}
            disabled={busy || changed || !user.email}
            onClick={() =>
              visibility.mutate(
                { showEmail: !show },
                { onSuccess: () => saved(show ? 'Email hidden' : 'Email shown on your profile') },
              )
            }
            className={`flex h-11 w-[68px] shrink-0 items-center rounded-full border-2 border-[#331400] p-1 disabled:opacity-50 ${focus} ${show ? 'bg-[#FFD54A]' : 'bg-[#E4DCD5]'}`}
          >
            <span
              className={`size-8 rounded-full bg-[#331400] motion-safe:transition-transform ${show ? 'translate-x-6' : ''}`}
            />
          </button>
        </div>
      )}
      <FormError error={visibility.error} />
      <Footer
        primary={
          <>
            Send link <ArrowRight aria-hidden="true" size={18} />
          </>
        }
        pending={update.isPending}
        disabled={!valid || busy}
      />
    </form>
  )
}