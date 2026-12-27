import { useState } from 'react'
import { LockKeyhole } from 'lucide-react'
import type { ProfileVisibility } from '../api/settings.api'
import { useUpdatePrivacy } from '../hooks/use-account-settings'
import { EditorTitle, Footer, FormError, phrase, RadioTick, type Actions } from './SettingsUI'

function Phone({ value }: { value: ProfileVisibility }) {
  return (
    <span
      aria-hidden="true"
      className="mx-auto flex h-[150px] w-24 flex-col items-center justify-center gap-2 rounded-[18px] border-2 border-[#331400] bg-white px-2"
    >
      {value === 'public' ? (
        <>
          <span className="size-7 rounded-full border-[1.5px] border-[#331400] bg-[#FFD54A]" />
          <span className="mb-1 h-1.5 w-9 rounded-full bg-[#331400]" />
          {[0, 1, 2].map((n) => (
            <span key={n} className="h-3.5 w-full rounded border-[1.5px] border-[#331400]" />
          ))}
        </>
      ) : (
        <>
          <LockKeyhole size={24} strokeWidth={2} />
          <span className="text-center text-[10px] leading-tight font-semibold">This page is private</span>
        </>
      )}
    </span>
  )
}

export function PrivacySection({ current, close, saved }: Actions & { current: ProfileVisibility }) {
  const [value, setValue] = useState(current)
  const update = useUpdatePrivacy()
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (update.isPending) return
        if (value === current) return close()
        update.mutate(value, { onSuccess: () => saved('Your page is ' + value) })
      }}
    >
      <EditorTitle>02 · Privacy</EditorTitle>
      <p className={phrase}>
        My page is <span className="bg-[#FFD54A] px-1.5 text-[#331400]">{value}</span>
      </p>
      <div role="radiogroup" aria-label="Profile visibility" className="mt-6 flex flex-col gap-4 md:flex-row">
        {(['public', 'private'] as const).map((option) => (
          <label key={option} className="relative flex flex-1 cursor-pointer">
            <input
              type="radio"
              name="visibility"
              value={option}
              aria-label={option === 'public' ? 'Public' : 'Private'}
              className="peer sr-only"
              checked={value === option}
              disabled={update.isPending}
              onChange={() => {
                update.reset()
                setValue(option)
              }}
            />
            <span className="flex flex-1 flex-col gap-3 rounded-[22px] border-2 border-[#E4DCD5] bg-white p-4 text-left peer-checked:border-[#331400] peer-checked:bg-[#FFF6D6] peer-checked:shadow-[4px_4px_0_#331400] peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-4 peer-focus-visible:outline-[#ffad19] motion-safe:transition motion-safe:hover:-translate-y-0.5">
              <Phone value={option} />
              <span className="flex items-center justify-between text-xl font-semibold capitalize">
                {option}
                <RadioTick checked={option === value} />
              </span>
              <span className="text-sm text-[#7A6253]">
                {option === 'public'
                  ? 'Anyone with your link can see your page.'
                  : 'Visitors see a lock instead of your links.'}
              </span>
            </span>
          </label>
        ))}
      </div>
      <FormError error={update.error} />
      <Footer primary={current === value ? 'Done' : 'Make it ' + value} pending={update.isPending} />
    </form>
  )
}