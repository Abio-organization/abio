import { useState } from 'react'
import { useUpdateNotifications } from '../hooks/use-account-settings'
import { card, EditorTitle, Footer, FormError, phrase, type Actions } from './SettingsUI'

// TODO: add "Once a day" when the API supports a frequency beyond emailOnLinkTap.
const modes = [
  { name: 'Every tap', value: true },
  { name: 'Off', value: false },
]

export function NotificationsSection({
  current,
  email,
  close,
  saved,
}: Actions & { current: boolean; email: string }) {
  const [enabled, setEnabled] = useState(current)
  const [time] = useState(() => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }))
  const update = useUpdateNotifications()
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (update.isPending) return
        if (enabled === current) return close()
        update.mutate(enabled, { onSuccess: () => saved(enabled ? 'Tap emails on' : 'Tap emails off') })
      }}
    >
      <EditorTitle>03 · Alerts</EditorTitle>
      <p className={phrase}>
        <span className="text-[#331400]">{enabled ? 'Email me' : 'Don’t email me'}</span> when someone taps my
        link.
      </p>
      <div
        role="radiogroup"
        aria-label="Tap emails"
        className="mt-6 inline-flex max-w-full rounded-full bg-[#F6F2EE] p-1"
      >
        {modes.map((mode) => (
          <label key={mode.name} className="relative cursor-pointer">
            <input
              type="radio"
              className="peer sr-only"
              name="alerts"
              value={String(mode.value)}
              checked={enabled === mode.value}
              disabled={update.isPending}
              onChange={() => {
                update.reset()
                setEnabled(mode.value)
              }}
            />
            <span className="flex min-h-11 items-center justify-center rounded-full px-5 text-[15px] font-semibold peer-checked:bg-white peer-checked:shadow-sm peer-checked:shadow-[#331400]/10 peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#ffad19] motion-safe:transition-colors">
              {mode.name}
            </span>
          </label>
        ))}
      </div>
      <div className="mt-6 mb-3 text-xs font-bold tracking-[0.16em] text-[#7A6253]">EMAIL PREVIEW</div>
      <div className={`relative mx-1 mb-10 motion-safe:transition-opacity ${enabled ? '' : 'opacity-35'}`}>
        <div
          aria-hidden="true"
          className="absolute inset-[10px_-6px_-8px_10px] rounded-[20px] border-2 border-[#331400] bg-[#FFF6D6]"
        />
        <div className={`relative -rotate-[1.2deg] ${card}`}>
          <div className="flex items-start gap-2.5">
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center border-2 border-[#331400] bg-[#FFD54A] text-2xl font-bold"
            >
              A
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold">A.bio</p>
              <p className="truncate text-sm text-[#7A6253]" title={email}>
                to {email}
              </p>
            </div>
            <span className="shrink-0 text-xs text-[#7A6253]">{time}</span>
          </div>
          <p className="mt-4 font-semibold">Someone just tapped your TikTok</p>
          <p className="mt-1 text-sm text-[#7A6253]">See how your links are doing in Analytics.</p>
        </div>
      </div>
      <FormError error={update.error} />
      <Footer primary="Save" pending={update.isPending} />
    </form>
  )
}