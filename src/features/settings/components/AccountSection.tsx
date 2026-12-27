import { useState } from 'react'
import { Check, Loader2, X } from 'lucide-react'
import type { User } from '@/features/auth/types'
import { useUpdateProfile } from '@/features/profile/hooks/use-profile'
import { useUsernameAvailability } from '@/features/profile/hooks/use-username-availability'
import { getApiErrorMessage } from '@/shared/lib/api-error'
import {
  bigInput,
  card,
  chip,
  EditorTitle,
  focus,
  Footer,
  FormError,
  phrase,
  type Actions,
} from './SettingsUI'

type EditorProps = Actions & { user: User }

export function UsernameEditor({ user, saved }: EditorProps) {
  const original = user.profile?.username ?? ''
  const [draft, setDraft] = useState(original)
  const mutation = useUpdateProfile()
  const unchanged = draft === original
  const available = useUsernameAvailability(draft, original)
  const host = window.location.host
  // TODO: enable dotted names when check-username and profile updates both accept them.
  const hasDot = draft.includes('.')
  const busy = draft !== available.checkedUsername || available.isChecking
  const valid = !unchanged && /^[a-z0-9_]{3,24}$/.test(draft)
  const claimable = valid && !busy && !available.error && available.isAvailable === true
  const taken = valid && !busy && !available.error && available.isAvailable === false
  const failed = valid && !busy && Boolean(available.error)
  const edit = (value: string) => {
    mutation.reset()
    setDraft(
      value
        .toLowerCase()
        .replace(/[^a-z0-9_.]/g, '')
        .slice(0, 24),
    )
  }
  const suggestions = Array.from(
    new Set([
      draft.slice(0, 23) + '_',
      draft.slice(0, 22) + 'hq',
      'its' + draft.slice(0, 21),
      ...[1, 2, 3, 4, 5].map((i) => draft.slice(0, 22) + '_' + i),
    ]),
  )
    .filter((name) => name !== draft && name !== original)
    .slice(0, 3)
  const status =
    unchanged && original
      ? "That's you already"
      : draft.length < 3
        ? 'At least 3 characters'
        : hasDot
          ? 'Dots aren’t supported yet. Try an underscore.'
          : busy
            ? 'Checking availability…'
            : failed
              ? getApiErrorMessage(available.error, 'Couldn’t check this name.')
              : claimable
                ? '@' + draft + ' is yours to claim'
                : taken
                  ? '@' + draft + ' is taken'
                  : 'Name unavailable'
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (!claimable || mutation.isPending) return
        mutation.mutate({ username: draft }, { onSuccess: () => saved('You’re now @' + draft) })
      }}
    >
      <EditorTitle>01 · Username</EditorTitle>
      <label className={`block ${phrase}`}>
        Hi, I'm
        <span className="mt-3 flex items-center gap-1 text-[#331400]">
          <span aria-hidden="true">@</span>
          <input
            data-initial
            aria-label="Username"
            aria-describedby="username-state"
            value={draft}
            onChange={(e) => edit(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            disabled={mutation.isPending}
            className={`${bigInput} ${focus}`}
          />
        </span>
      </label>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span
          role="status"
          id="username-state"
          aria-live="polite"
          className={`inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold [overflow-wrap:anywhere] ${claimable ? 'border-2 border-[#331400] bg-[#FFD54A]' : 'border-[1.5px] border-dashed border-[#331400]'}`}
        >
          {claimable ? (
            <Check aria-hidden="true" size={16} />
          ) : taken ? (
            <X aria-hidden="true" size={16} />
          ) : busy && valid ? (
            <Loader2 aria-hidden="true" size={16} className="motion-safe:animate-spin" />
          ) : null}
          {status}
        </span>
        {failed && (
          <button className={`${chip} ${focus}`} type="button" onClick={available.retry}>
            Retry
          </button>
        )}
      </div>
      <FormError error={mutation.error} />
      {taken && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-sm text-[#7A6253]">Try</span>
          {suggestions.map((name) => (
            <button type="button" key={name} onClick={() => edit(name)} className={`${chip} ${focus}`}>
              @{name}
            </button>
          ))}
        </div>
      )}
      <div className={`mt-5 [overflow-wrap:anywhere] ${card}`}>
        <p className="mb-1 text-sm text-[#7A6253]">{unchanged ? 'Your link' : 'Your link becomes'}</p>
        <strong className="text-lg">
          {host}/<span className="bg-[#FFD54A] px-0.5">{draft || 'username'}</span>
        </strong>
        {original && !unchanged && (
          <p className="mt-3 text-sm text-[#7A6253]">
            {host}/{original} will stop working. Update it anywhere you've shared it.
          </p>
        )}
      </div>
      <Footer
        cancel={original ? 'Keep @' + original : 'Cancel'}
        primary={draft ? 'Claim @' + draft : 'Claim name'}
        pending={mutation.isPending}
        disabled={!claimable}
      />
    </form>
  )
}

const ideas = ['Building in public', 'DM for collabs', 'Lagos · creator', 'Going places']
export function BioEditor({ user, saved, close }: EditorProps) {
  const original = user.profile?.bio ?? ''
  const [bio, setBio] = useState(original)
  const update = useUpdateProfile()
  const name = user.name || user.profile?.username || 'Your profile'
  const remaining = 80 - bio.length
  const perimeter = Math.PI * 32
  const edit = (text: string) => {
    update.reset()
    setBio(text)
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (update.isPending || remaining < 0) return
        if (bio.trim() === original) return close()
        update.mutate({ bio: bio.trim() }, { onSuccess: () => saved('Bio saved') })
      }}
    >
      <EditorTitle>01 · Bio</EditorTitle>
      <label htmlFor="bio" className={phrase}>
        My bio says
      </label>
      <div className="relative mt-3">
        <textarea
          id="bio"
          data-initial
          rows={2}
          maxLength={80}
          aria-describedby="bio-remaining"
          value={bio}
          onChange={(e) => edit(e.target.value)}
          placeholder="Your bio"
          disabled={update.isPending}
          className={`${bigInput} ${focus} block resize-none pr-14 text-[30px] leading-tight font-medium`}
        />
        <div className="pointer-events-none absolute right-2 bottom-2 grid size-10 place-items-center text-xs font-semibold">
          <svg
            viewBox="0 0 40 40"
            className="absolute inset-0 size-10 -rotate-90 fill-none"
            aria-hidden="true"
            strokeWidth="3"
          >
            <circle cx="20" cy="20" r="16" className="stroke-[#E4DCD5]" />
            <circle
              cx="20"
              cy="20"
              r="16"
              strokeDasharray={Math.min(1, bio.length / 80) * perimeter + ' ' + perimeter}
              className="stroke-[#331400] motion-safe:transition-[stroke-dasharray]"
            />
          </svg>
          <span id="bio-remaining">
            {remaining}
            <span className="sr-only"> characters left</span>
          </span>
        </div>
      </div>
      {remaining < 0 && (
        <p className="mt-3 text-sm">
          Your saved bio is longer than 80 characters. Shorten it to save a new version.
        </p>
      )}
      <FormError error={update.error} />
      <div className="mt-5 flex flex-wrap gap-2">
        {ideas.map((idea) => (
          <button
            key={idea}
            type="button"
            disabled={update.isPending}
            onClick={() => edit(idea)}
            className={`${chip} ${focus}`}
          >
            {idea}
          </button>
        ))}
      </div>
      <div className="mt-5 flex items-center gap-3.5 rounded-[22px] bg-[#FFF6D6] p-[18px]">
        <span
          aria-hidden="true"
          className="grid size-[52px] shrink-0 place-items-center rounded-full border-2 border-[#331400] bg-[#FFD54A] text-2xl font-bold"
        >
          {Array.from(name)[0]?.toUpperCase()}
        </span>
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <p className="mb-1 text-xs font-bold tracking-[0.16em] text-[#7A6253]">ON YOUR PAGE</p>
          <p className="font-semibold">
            {name} <span className="text-sm font-normal text-[#7A6253]">/{user.profile?.username}</span>
          </p>
          <p className="text-sm whitespace-pre-wrap">{bio.trim() || 'Your bio shows here'}</p>
        </div>
      </div>
      <Footer primary="Save bio" pending={update.isPending} disabled={remaining < 0} />
    </form>
  )
}