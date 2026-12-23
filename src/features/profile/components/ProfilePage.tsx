import { Dialog } from '@base-ui/react/dialog'
import { Loader2, Maximize2, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { ensureGoogleFontsLoaded } from '@/features/appearance/lib'
import { useCurrentUser } from '@/features/auth/hooks/use-auth'
import { useGetAllLinks } from '@/features/links'
import { Loader } from '@/shared/components/loader'
import { PhoneDisplay } from '@/shared/components/PhoneDisplay'
import { usePhoneDisplayProps } from '@/shared/hooks/usePhoneDisplayProps'
import { AddLinkDialog } from './AddLinkDialog'
import { LinkList } from './LinkList'
import { ProfileHeader } from './ProfileHeader'
import { SharePanel } from './SharePanel'
import './profile-page.css'

function LivePreview({ highlightedId }: { highlightedId: string | null }) {
  const { buttonStyle, fontStyle, selectedTheme, profile, links, isLoading } = usePhoneDisplayProps()
  useEffect(() => {
    ensureGoogleFontsLoaded()
  }, [])

  const ordered = [...links].sort((a, b) => a.displayOrder - b.displayOrder)
  // PhoneDisplay omits hidden links. Only the visible position is used for the desktop hover effect.
  const position = highlightedId
    ? ordered.filter((link) => link.isVisible).findIndex((link) => link.id === highlightedId) + 1
    : 0
  const phone = isLoading ? (
    <Loader2 role="status" aria-label="Loading preview" className="animate-spin" />
  ) : (
    <div className="view-window">
      <PhoneDisplay
        buttonStyle={buttonStyle}
        fontStyle={fontStyle}
        selectedTheme={selectedTheme}
        profile={profile}
        links={ordered}
        className="real-page"
        contentClassName="preview-body"
      />
    </div>
  )

  return (
    <aside className="preview-panel" aria-label="Live preview">
      <div className="preview-header">
        <h2>
          <i aria-hidden="true" />
          Live preview
        </h2>
        <Dialog.Root>
          <Dialog.Trigger aria-label="Expand preview" title="Expand preview">
            <Maximize2 size={18} />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop className="ab-profile-shade" />
            <Dialog.Popup className="ab-profile-popup expanded">
              <div className="pophead">
                <Dialog.Title>Preview</Dialog.Title>
                <Dialog.Close aria-label="Close">
                  <X />
                </Dialog.Close>
              </div>
              {phone}
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
      <div className="previewStage">
        {position > 0 && (
          <style>{`.ab-profile .previewStage .preview-body > div > div:nth-child(${position}) {
            transform:translate(-2px,-2px);outline:2px solid #161514;outline-offset:1px;
          }`}</style>
        )}
        {phone}
      </div>
    </aside>
  )
}

export function ProfilePage() {
  const { data: user, isLoading: userLoading } = useCurrentUser()
  const { data: linkData, isLoading: linksLoading } = useGetAllLinks()
  const [shareOpen, setShareOpen] = useState(false)
  const [highlightedId, setHighlightedId] = useState<string | null>(null)

  if (userLoading || !user) {
    return (
      <div className="ab-profile flex h-full items-center justify-center">
        <Loader />
      </div>
    )
  }
  const username = user.profile?.username
  const greeting = username || user.name
  const links = linkData ?? []
  const hasStats = linkData?.every((link) => Number.isFinite(link.clickCount) && typeof link.isVisible === 'boolean')
  const visible = links.filter((link) => link.isVisible).length
  const total = links.reduce((sum, link) => sum + (link.clickCount ?? 0), 0)
  return (
    <div className="ab-profile ab-my-page">
      <header className="workspaceHead">
        <h1 title={greeting}>
          <span>Hi, {greeting}</span>
          
        </h1>
        <SharePanel username={username ?? null} />
      </header>
      <div className="workgrid">
        <section className="editorSide ab-profile-content">
          <ProfileHeader
            user={user}
            stats={hasStats ? { clicks: total, live: visible } : undefined}
            onShare={() => setShareOpen(true)}
          />
          <div className="library-head">
            <div>
              <h2 id="profile-links-title">My links</h2>
              <p aria-live="polite">
                {linksLoading ? (
                  'Loading links…'
                ) : (
                  <>
                    <span>{visible.toLocaleString()} visible</span>
                    <b aria-hidden="true">·</b>
                    <span>
                      {total.toLocaleString()} total {total === 1 ? 'click' : 'clicks'}
                    </span>
                  </>
                )}
              </p>
            </div>
            <div className="add ab-profile-add">
              <AddLinkDialog />
            </div>
          </div>
          <div className="library ab-profile-links" role="region" aria-labelledby="profile-links-title">
            {linksLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              </div>
            ) : (
              <LinkList links={links} />
            )}
          </div>
        </section>
        <LivePreview highlightedId={highlightedId} />
      </div>
    </div>
  )
}
