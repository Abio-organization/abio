import { useMemo, useState } from 'react'
import {
  AlignCenter,
  AlignLeft,
  ArrowUpRight,
  Check,
  Eye,
  Italic,
  RotateCcw,
  Underline,
} from 'lucide-react'
import { ColorPicker } from '@/features/appearance/components/ColorPicker'
import { ThemeSelector } from '@/features/appearance/components/ThemeSelector'
import { WallpaperSelector } from '@/features/appearance/components/WallpaperSelector'
import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/lib/utils'
import { validAppearance, type StaffAppearance } from '../api/profile-appearance'
import { profileUrl } from '../api/staff-links'
import { linksForProfile } from '../api/profile-links'
import { Action, Choice, Modal, PageHeading, Surface } from '../components/BusinessUI'
import { AudienceSelect } from '../components/ProfileLinks'
import { StaffProfileCard } from '../employees/StaffProfile'
import type { BusinessProps } from '../hooks/use-business'
import { staffFonts, fromTheme, profileStyles, readWallpaper, staffThemes } from './presentation'

const tabs = ['Themes', 'Wallpaper', 'Buttons', 'Text'] as const

function Swatches({
  label,
  value,
  change,
  clear = false,
}: {
  label: string
  value?: string | null
  change: (color: string | null) => void
  clear?: boolean
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-[13px] font-medium">{label}</legend>
      <ColorPicker value={value} allowNone={clear} onChange={change} />
    </fieldset>
  )
}

function Options<T extends string>({
  label,
  items,
  value,
  onPick,
}: {
  label: string
  items: readonly T[]
  value: T | undefined
  onPick: (item: T) => void
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-[13px] font-medium">{label}</legend>
      <div className="flex gap-1 rounded-xl bg-muted/60 p-1">
        {items.map((item) => (
          <Button
            key={item}
            variant="ghost"
            onClick={() => onPick(item)}
            aria-pressed={value === item}
            className="h-11 min-w-0 flex-1 rounded-lg px-1 text-[12px] capitalize hover:bg-card/60 aria-pressed:bg-card aria-pressed:shadow-xs sm:h-8.5"
          >
            {item === 'Center' && <AlignCenter />}
            {item === 'Left' && <AlignLeft />}
            {item}
          </Button>
        ))}
      </div>
    </fieldset>
  )
}

export function BusinessAppearance({ business: b }: BusinessProps) {
  const { data } = b
  const themes = useMemo(() => staffThemes(), [])
  const saved = data.appearance ?? themes[0].look
  const [look, setLook] = useState(saved)
  const [tab, setTab] = useState<(typeof tabs)[number]>('Themes')
  const [view, setView] = useState(false)
  const [busy, setBusy] = useState(false)
  const [issue, setIssue] = useState('')
  const [gallery, setGallery] = useState(false)
  const [handle, setHandle] = useState<string | null>(null)
  const people = data.staff.filter((p) => p.status === 'Active')
  const person = people.find((p) => p.handle === handle) ?? people[0]
  const links = person ? linksForProfile(data.profileLinks, person.handle) : []
  const { button, font } = look
  const dirty = JSON.stringify(saved) !== JSON.stringify(look)
  const style = profileStyles(look)
  const [version, setVersion] = useState(0)
  function patch(changes: Partial<StaffAppearance>) {
    setIssue('')
    setLook((previous) => ({ ...previous, ...changes }))
  }
  async function wallpaper(value: string) {
    if (!value.startsWith('blob:')) return patch({ wallpaper: value })
    setBusy(true)
    try {
      patch({ wallpaper: await readWallpaper(value) })
    } catch {
      setIssue('Could not read that image. Try a smaller JPG, PNG or WebP.')
    } finally {
      setBusy(false)
    }
  }
  async function save() {
    setBusy(true)
    setIssue('')
    try {
      await b.saveAppearance(look)
    } catch (error) {
      setIssue(error instanceof Error ? error.message : 'Could not save. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const preview = person ? (
    <div className="grid min-w-0 gap-4">
      <AudienceSelect preview people={people} value={person.handle} onSelect={setHandle} />
      <div className="max-h-[65dvh] min-w-0 overflow-y-auto rounded-2xl border border-black/5 shadow-sm dark:border-white/10">
        <StaffProfileCard
  address={profileUrl(data.subdomain, person.handle).replace(/^https?:\/\//, '')}
  data={{
    company: data.company,
    name: person.name,
    department: person.department,
    appearance: look,
    links: links,
  }}
/>
      </div>
      {!links.length && (
        <p className="text-center text-xs leading-5 text-muted-foreground">
          Sample links only. Add real links in Add-ons.
        </p>
      )}
    </div>
  ) : (
    <p>No active staff profiles yet.</p>
  )
  return (
    <>
      <PageHeading title="Appearance" detail="One design for all active staff profiles.">
        <Button
          variant="ghost"
          className="h-11 rounded-full px-2 text-[13px] sm:h-9"
          disabled={busy || !dirty}
          onClick={() => {
            setLook(saved)
            setVersion((v) => v + 1)
            setIssue('')
          }}
        >
          <RotateCcw />
          Reset
        </Button>
        <Button
          variant="outline"
          className="h-11 rounded-full px-3 text-[13px] md:hidden"
          onClick={() => setView(true)}
        >
          <Eye />
          Preview
        </Button>
        <Action disabled={!dirty || busy} onClick={save}>
          {busy ? 'Working…' : 'Save changes'}
        </Action>
      </PageHeading>
      {issue && (
        <p role="alert" className="mb-4 text-sm text-destructive">
          {issue}
        </p>
      )}
      <div className="grid min-w-0 items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(288px,36%)] xl:gap-7">
        <Surface className="gap-5 p-4 sm:p-5">
          <div
            className="flex gap-1 rounded-xl bg-muted/60 p-1"
            role="group"
            aria-label="Appearance tools"
          >
            {tabs.map((t) => (
              <Button
                key={t}
                variant="ghost"
                aria-pressed={tab === t}
                onClick={() => setTab(t)}
                className="h-11 min-w-0 flex-1 rounded-lg px-0 text-[11px] font-medium hover:bg-card/70 aria-pressed:bg-card aria-pressed:shadow-xs sm:h-8.5 sm:text-[13px]"
              >
                {t}
              </Button>
            ))}
          </div>
          {person && (
            <button
              type="button"
              aria-label="Open live preview"
              onClick={() => setView(true)}
              className="flex min-h-20 items-center gap-3 rounded-xl border border-black/5 p-3 text-left md:hidden"
              style={style.card}
            >
              <span className="min-w-0 flex-1 truncate font-semibold">{person.name}</span>
              <span
                className="flex min-w-0 max-w-[60%] items-center gap-2 border px-3 py-2 text-xs"
                style={style.link}
              >
                <span className="truncate">{links[0]?.title ?? 'Sample link'}</span>
                <ArrowUpRight className="size-3 shrink-0" />
              </span>
            </button>
          )}
          <fieldset disabled={busy} className="grid min-w-0 gap-5 disabled:opacity-70">
            {tab === 'Themes' && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[15px] font-semibold tracking-tight">Profile themes</h2>
                  {window.location.protocol !== 'file:' && (
                    <Button
                      variant="ghost"
                      className="h-9 rounded-lg px-2 text-xs"
                      aria-expanded={gallery}
                      onClick={() => setGallery(!gallery)}
                    >
                      {gallery ? 'Back to presets' : 'Browse Abio themes'}
                    </Button>
                  )}
                </div>
                {gallery ? (
                  <ThemeSelector
                    selectedThemeId={null}
                    onSelect={(theme) => {
                      const next = fromTheme(theme, look)
                      if (!validAppearance(next))
                        return setIssue(
                          'This theme uses an unsupported colour or wallpaper. Choose another theme.',
                        )
                      patch(next)
                    }}
                  />
                ) : (
                  <div className="grid grid-cols-2 gap-x-3 gap-y-4 min-[420px]:grid-cols-3">
                    {themes.map(({ name, look: theme }) => {
                      const selected =
                        JSON.stringify({ ...theme, layout: look.layout }) === JSON.stringify(look)
                      const styles = profileStyles(theme)
                      return (
                        <button
                          key={name}
                          type="button"
                          onClick={() => patch({ ...theme, layout: look.layout })}
                          aria-pressed={selected}
                          className="group grid min-w-0 cursor-pointer gap-2 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              'relative grid h-[110px] justify-items-center gap-1.5 overflow-hidden rounded-xl border border-black/10 p-3 motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 sm:h-[132px] sm:p-4',
                              selected && 'ring-2 ring-foreground ring-offset-2 ring-offset-card',
                            )}
                            style={styles.card}
                          >
                            <span className="grid size-8 place-items-center rounded-full bg-current sm:size-9">
                              <span
                                className="text-sm font-semibold"
                                style={{
                                  color: theme.heading === '#ffffff' ? 'var(--brand-ink)' : 'white',
                                }}
                              >
                                Aa
                              </span>
                            </span>
                            <span className="h-1 w-1/3 rounded-full bg-current opacity-70" />
                            {[0, 1].map((i) => (
                              <span
                                key={i}
                                className="grid h-4 w-[90%] max-w-32 place-items-center border sm:h-5"
                                style={styles.link}
                              >
                                <span className="h-[3px] w-1/3 rounded-full bg-current opacity-55" />
                              </span>
                            ))}
                            {selected && (
                              <span className="absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-foreground text-background">
                                <Check className="size-3" strokeWidth={3} />
                              </span>
                            )}
                          </span>
                          <span className="text-center text-xs font-medium">{name}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
                <div className="border-t border-muted pt-5">
                  <Options
                    label="Profile alignment"
                    items={['Center', 'Left'] as const}
                    value={look.layout}
                    onPick={(layout) => patch({ layout })}
                  />
                </div>
              </>
            )}
            {tab === 'Wallpaper' && (
              <div className="min-w-0 [&_button]:rounded-lg [&_button]:shadow-none [&_.h-24]:w-full [&_.h-24]:rounded-xl [&_div]:min-w-0 [&_div]:max-w-full">
                <WallpaperSelector
                  key={version}
                  wallpaper={look.wallpaper}
                  onFileChange={() => {}}
                  onWallpaperChange={wallpaper}
                />
              </div>
            )}
            {tab === 'Buttons' && (
              <>
                <Options
                  label="Shape"
                  items={['sharp', 'curved', 'round'] as const}
                  value={button.type}
                  onPick={(type) => patch({ button: { ...button, type } })}
                />
                <Swatches
                  label="Button colour"
                  value={button.fillColor}
                  change={(color) =>
                    patch({ button: { ...button, fillColor: color ?? button.fillColor } })
                  }
                />
                <Swatches
                  label="Outline"
                  clear
                  value={button.strokeColor}
                  change={(strokeColor) => patch({ button: { ...button, strokeColor } })}
                />
                <label className="grid gap-2 font-medium">
                  <span className="flex justify-between">
                    Fill opacity{' '}
                    <span className="text-muted-foreground tabular-nums">
                      {Math.round((button.opacity ?? 1) * 100)}%
                    </span>
                  </span>
                  <input
                    className="h-6 w-full cursor-pointer accent-foreground"
                    type="range"
                    min="0"
                    max="100"
                    value={Math.round((button.opacity ?? 1) * 100)}
                    onChange={(e) =>
                      patch({ button: { ...button, opacity: e.target.valueAsNumber / 100 } })
                    }
                  />
                </label>
                <Options
                  label="Shadow"
                  items={['none', 'soft', 'hard'] as const}
                  value={button.shadow}
                  onPick={(shadow) => patch({ button: { ...button, shadow } })}
                />
              </>
            )}
            {tab === 'Text' && (
              <>
                <Choice
                  label="Font family"
                  items={staffFonts}
                  value={font.name}
                  onChange={(name) => patch({ font: { ...font, name } })}
                />
                <Options
                  label="Link weight"
                  items={['regular', 'medium', 'semibold', 'bold'] as const}
                  value={font.weight}
                  onPick={(weight) => patch({ font: { ...font, weight } })}
                />
                <div className="flex gap-2">
                  {(['italic', 'underline'] as const).map((key) => (
                    <Button
                      key={key}
                      variant="outline"
                      className="h-11 rounded-lg text-xs capitalize aria-pressed:bg-primary aria-pressed:text-primary-foreground sm:h-9"
                      aria-pressed={font[key]}
                      onClick={() => patch({ font: { ...font, [key]: !font[key] } })}
                    >
                      {key === 'italic' ? <Italic /> : <Underline />}
                      {key}
                    </Button>
                  ))}
                </div>
                <Swatches
                  label="Profile text"
                  value={look.heading}
                  change={(color) => patch({ heading: color ?? look.heading })}
                />
                <Swatches
                  label="Link text"
                  value={font.fillColor}
                  change={(color) => patch({ font: { ...font, fillColor: color ?? font.fillColor } })}
                />
              </>
            )}
          </fieldset>
        </Surface>
        <aside aria-label="Live preview" className="sticky top-20 hidden min-w-0 space-y-3 md:block">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-tight">Live preview</h2>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
              <span className={cn('size-1.5 rounded-full', dirty ? 'bg-primary' : 'bg-emerald-500')} />
              {dirty ? 'Unsaved' : 'Saved'}
            </span>
          </div>
          {preview}
        </aside>
      </div>
      {view && (
        <Modal
          title="Live preview"
          description="Switch staff to check their individual links."
          close={() => setView(false)}
        >
          {preview}
        </Modal>
      )}
    </>
  )
}