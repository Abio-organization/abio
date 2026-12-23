import type { CSSProperties } from 'react'
import { selectedThemeToWallpaperConfig, themePreviewStyle } from '@/features/appearance/lib'
import type { Link } from '@/features/links/types'
import { PhoneDisplay } from '@/shared/components/PhoneDisplay'
import { usePhoneDisplayProps } from '@/shared/hooks/usePhoneDisplayProps'

export function EditLinkPreview({ link, revision }: { link: Link; revision: number }) {
  const { profile, buttonStyle, fontStyle, selectedTheme } = usePhoneDisplayProps()
  const previewBackground = themePreviewStyle(selectedThemeToWallpaperConfig(selectedTheme))

  return (
    <div
      className="edit-stage"
      inert
      aria-hidden="true"
      style={previewBackground as CSSProperties}
    >
      <span className="edit-live">
        <span className="edit-meter" key={revision}>
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
        Live preview
      </span>
      {/* Render one real public button. A hidden link is visible only in this inert preview. */}
      <PhoneDisplay
        profile={profile}
        fontStyle={fontStyle}
        buttonStyle={buttonStyle}
        links={[{ ...link, isVisible: true }]}
        selectedTheme="fill:transparent"
        className="edit-phone"
        profileHeaderClassName="edit-phone-header"
        contentClassName="edit-phone-content"
        onShareLink={() => {}}
        fullBleed
      />
    </div>
  )
}
