import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { BarChart2, GripVertical, Pencil, Trash2 } from 'lucide-react'

import { Switch } from '@/shared/components/ui/switch'
import { cn } from '@/shared/lib/utils'
import { getPlatformIcon } from '@/shared/components/PlatformIcon'

import type { Link } from '@/features/links/types'
import { normalizeWhatsAppUrl } from '@/features/onboarding/data'

interface LinkRowProps {
  link: Link
  onStartEdit: (trigger: HTMLButtonElement) => void
  onToggleVisible: (isVisible: boolean) => void
  onRequestDelete: () => void
}

export function LinkRow({ link, onStartEdit, onToggleVisible, onRequestDelete }: LinkRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: link.id })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-link-id={link.id}
      className={cn(
        'flex items-center gap-2 border border-[#331400]/10 bg-[#FAFAFC] shadow-lg p-2 md:p-6 dark:border-[#F5EEE4]/10 dark:bg-white/5',
        isDragging && 'opacity-50',
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="shrink-0 cursor-grab touch-none text-[#331400]/30 active:cursor-grabbing dark:text-[#F5EEE4]/30"
      >
        <GripVertical className="h-7 w-7 text-[#ff0000]" />
      </button>

      <div className="flex h-8 w-8 md:h-10 md:w-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-[#331400] dark:text-[#F5EEE4]">
        {link.icon_link ? (
          <img src={link.icon_link} alt="" className="h-full w-full object-cover" />
        ) : (
          getPlatformIcon(link.platform, 'h-8 w-8 md:h-8 md:w-8')
        )}
      </div>

      <div className="min-w-0 flex-1  ">
        <p className="truncate text-sm lg:text-[15px] mb-1 font-semibold text-[#331400] dark:text-[#F5EEE4]">{link.title}</p>
        <p className="truncate text-xs text-[#666464] mb-1 dark:text-[#F5EEE4]/50">
          {link.platform === 'whatsapp' ? normalizeWhatsAppUrl(link.url) : link.url}
        </p>
        <span className="mt-0.5 flex items-center gap-1 text-xs text-[#666464] dark:text-[#F5EEE4]/50">
          <BarChart2 className="h-3.5 w-3.5" />
          {link.clickCount} clicks
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <Switch checked={link.isVisible} onCheckedChange={onToggleVisible} />
        <button
          type="button"
          onClick={(event) => onStartEdit(event.currentTarget)}
          aria-label={`Edit ${link.title}`}
          aria-haspopup="dialog"
          className="text-[#331400]/40 hover:text-[#331400] dark:text-[#F5EEE4]/40 dark:hover:text-[#F5EEE4]"
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button type="button" onClick={onRequestDelete} className="text-[#331400]/40 hover:text-red-600 dark:text-[#F5EEE4]/40">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}