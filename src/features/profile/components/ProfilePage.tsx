import { Loader2 } from "lucide-react";
import { Loader } from '@/shared/components/loader';
import { PhoneDisplay } from "@/shared/components/PhoneDisplay";
import { usePhoneDisplayProps } from "@/shared/hooks/usePhoneDisplayProps";

import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import { useGetAllLinks } from "@/features/links";

import { AddLinkDialog } from "@/features/profile/components/AddLinkDialog";
import { LinkList } from "@/features/profile/components/LinkList";
import { ProfileHeader } from "@/features/profile/components/ProfileHeader";
import { SharePanel } from "@/features/profile/components/SharePanel";

export function ProfilePage() {
  const { data: user, isLoading: userLoading } = useCurrentUser();
  const { data: links, isLoading: linksLoading } = useGetAllLinks();
  const phone = usePhoneDisplayProps();

  if (userLoading || !user) {
    return (
      <div className="ab-profile flex h-full items-center justify-center lg:h-auto lg:min-h-[60vh]">
        <Loader />
      </div>
    );
  }

  return (
    <div className="ab-profile h-full min-h-0 lg:grid lg:h-auto lg:gap-8 lg:grid-cols-[1fr_380px]">
      <style>{profileLayout}</style>
      <section className="min-w-0 max-lg:flex max-lg:h-full max-lg:min-h-0 max-lg:flex-col">
        <div className="ab-greeting mb-4 flex shrink-0 items-center justify-between gap-2 lg:mb-0">
          <h1 className="my-4 max-lg:min-w-0 max-lg:truncate lg:mb-10 lg:mt-0 text-2xl lg:text-3xl font-semibold text-[#331400] dark:text-[#F5EEE4]">
            Hi, {user.profile?.username ?? user.name}
          </h1>
          <div className="shrink-0 lg:hidden">
            <SharePanel username={user.profile?.username ?? null} />
          </div>
        </div>

        <div className="ab-profile-content min-h-0 max-lg:flex max-lg:flex-1 max-lg:flex-col">
          <ProfileHeader user={user} />
          <div className="ab-links-heading relative mt-8 shrink-0">
            <div className="flex -translate-y-1/2 flex-col gap-1 bg-[#FFFFFF] pr-3 dark:bg-[#1C1611]">
              <span id="profile-links-title" className="text-sm font-medium text-[#331400] dark:text-[#F5EEE4]">
                Links
              </span>
              <div className="h-[3px] w-6 bg-red-500" />
            </div>
          </div>

          <div
            role="region"
            aria-labelledby="profile-links-title"
            className="ab-profile-links no-scrollbar min-h-0 overflow-x-hidden overflow-y-auto pb-5 pr-1 max-lg:flex-1 max-lg:overscroll-y-contain lg:max-h-[calc(100vh-26rem)]"
          >
            {linksLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-[#331400]/50 dark:text-[#F5EEE4]/50" />
              </div>
            ) : (
              <LinkList links={links ?? []} />
            )}
          </div>
        </div>

        <div className="ab-profile-add pointer-events-none z-20 mt-4 flex shrink-0 justify-center pb-2 lg:sticky lg:bottom-0">
          <div className="pointer-events-auto w-auto md:w-full">
            <AddLinkDialog />
          </div>
        </div>
      </section>

      <aside className="hidden min-w-0 flex-col gap-6 lg:flex">
        <SharePanel username={user.profile?.username ?? null} />

        <div className="flex justify-center">
          {phone.isLoading ? (
            <Loader2 className="h-6 w-6 animate-spin text-[#331400]/50 dark:text-[#F5EEE4]/50" />
          ) : (
            <PhoneDisplay
              buttonStyle={phone.buttonStyle}
              fontStyle={phone.fontStyle}
              selectedTheme={phone.selectedTheme}
              profile={phone.profile}
              links={phone.links}
            />
          )}
        </div>
      </aside>
    </div>
  );
}

// Use the actual space left after the dashboard's padding and safe areas.
// On short screens the profile and links share one scroll pane, never two.
const profileLayout = `
  @media (max-width:63.999rem) {
    .ab-profile { container: profile / size; }
    .ab-profile-content > :first-child { flex-shrink:0; }
    .ab-greeting details[open] > div {
      max-height:calc(100cqh - 68px);
      overscroll-behavior:contain;
    }
    .ab-profile-links, .ab-profile-content { scroll-padding-block:8px; }
    .ab-profile textarea { font-size:16px; }
  }
  @container profile (max-height:480px) {
    .ab-greeting { margin-bottom:12px; }
    .ab-greeting h1 { margin-block:0; }
    .ab-links-heading { margin-top:20px; }
    .ab-profile-add { margin-top:8px; }
    .ab-profile-links:not(:has([data-link-id])) { padding-bottom:0; }
  }
  @container profile (max-height:360px) {
    .ab-profile-content {
      display:block;
      overflow-y:auto;
      overscroll-behavior:contain;
    }
    .ab-profile-links { overflow:visible; padding-bottom:4px; }
  }
  /* A landscape keyboard may leave less space than the controls alone. */
  @container profile (max-height:150px) {
    .ab-profile > section { overflow-y:auto; overscroll-behavior:contain; }
    .ab-profile-content { overflow:visible; flex:none; }
  }
`;
