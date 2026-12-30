import type { ComponentProps, ReactNode } from 'react'
import { Button } from '@/shared/components/ui/button'
import { Card } from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/shared/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { cn } from '@/shared/lib/utils'

export function Surface({ className, ...props }: ComponentProps<'div'>) {
  return (
    <Card
      className={cn(
        'min-w-0 gap-0 rounded-2xl border-black/[0.055] bg-card p-0 text-zinc-900 shadow-xs shadow-black/[0.035] dark:border-white/10 dark:text-foreground',
        className,
      )}
      {...props}
    />
  )
}
export function Action({ className, ...props }: ComponentProps<'button'>) {
  return (
    <Button
      type="button"
      className={cn(
        'h-11 gap-1.5 rounded-full bg-zinc-900 px-4 text-[13px] font-medium text-white hover:opacity-85 sm:h-8.5 dark:bg-foreground dark:text-background motion-reduce:transition-none',
        className,
      )}
      {...props}
    />
  )
}
export function Field({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  return (
    <label className="grid min-w-0 gap-1.5 text-[13px] font-medium">
      {label}
      <Input
        {...props}
        className={cn(
          'h-11 rounded-[9px] border-black/5 bg-muted/55 px-3 text-base font-normal placeholder:text-sm sm:h-9 md:text-[13px] dark:border-white/10',
          props.className,
        )}
      />
    </label>
  )
}
export function Choice({
  value,
  items,
  onChange,
  label,
}: {
  value: string
  items: readonly string[]
  onChange: (item: string) => void
  label: string
}) {
  return (
    <div className="grid gap-1.5 text-[13px] font-medium">
      {label}
      <Select
        value={value}
        onValueChange={(v) => {
          if (v) onChange(v)
        }}
      >
        <SelectTrigger
          aria-label={label}
          className="min-h-11 w-full rounded-[9px] border-black/5 bg-muted/55 px-3 text-[13px] sm:min-h-9 dark:border-white/10"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="rounded-xl">
          {items.map((item) => (
            <SelectItem key={item} value={item} className="min-h-10">
              {item}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
export function Modal({
  title,
  description,
  close,
  children,
  wide = false,
}: {
  title: string
  description: string
  close: () => void
  children: ReactNode
  wide?: boolean
}) {
  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) close()
      }}
    >
      <DialogContent
        className={cn(
          'max-h-[90dvh] grid-cols-[minmax(0,1fr)] gap-4 overflow-y-auto overscroll-contain rounded-[20px] border border-black/10 p-5 text-[13px] text-zinc-900 shadow-2xl shadow-black/15 motion-reduce:animate-none sm:max-w-[420px] sm:p-6 dark:border-white/10 dark:text-foreground [&_[data-slot=dialog-close]]:size-11',
          wide && 'sm:max-w-[610px]',
        )}
      >
        <div className="pr-7">
          <DialogTitle className="text-[19px] font-semibold tracking-tight">{title}</DialogTitle>
          <DialogDescription className="mt-1 text-[13px] leading-normal">{description}</DialogDescription>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  )
}
export function PageHeading({
  title,
  detail,
  children,
}: {
  title: string
  detail: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[23px] leading-tight font-semibold tracking-[-0.04em] sm:text-[26px]">
          {title}
        </h1>
        {detail && <div className="mt-1 text-[13px] leading-5 text-muted-foreground">{detail}</div>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2.5">{children}</div>}
    </div>
  )
}
export function Status({ value, dot = false }: { value: string; dot?: boolean }) {
  const good = ['Active', 'Delivered', 'Paid', 'Enabled'].includes(value)
  const muted = ['Inactive', 'N/A'].includes(value)
  return (
    <span
      className={cn(
        'inline-flex w-fit shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] leading-[14px] font-medium whitespace-nowrap',
        good
          ? 'bg-chart-4/10 text-emerald-700 dark:text-emerald-300'
          : muted
            ? 'bg-muted/75 text-muted-foreground'
            : 'bg-primary/20 text-amber-800 dark:text-primary',
      )}
    >
      {dot && value !== 'N/A' && <span className="size-[5px] rounded-full bg-current" />}
      {value}
    </span>
  )
}
export function Portrait({
  name,
  src,
  className,
}: {
  name: string
  src?: string | null
  className?: string
}) {
  const shape = cn(
    'grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-primary/35 text-[11px] font-semibold text-primary-foreground',
    className,
  )
  return src ? (
    <img alt="" className={cn(shape, 'object-cover')} src={src} />
  ) : (
    <span className={shape} aria-hidden="true">
      {name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()}
    </span>
  )
}