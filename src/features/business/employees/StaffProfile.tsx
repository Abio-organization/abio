import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight } from "lucide-react";
import { ProfileNotFoundPlaceholder } from "@/features/public-profile/components/ProfileNotFoundPlaceholder";
import { Loader } from "@/shared/components/loader";
import { getPlatformIcon } from "@/shared/components/PlatformIcon";
import type { PublicLink } from "../api/profile-links";
import type { StaffAppearance } from "../api/profile-appearance";
import { Portrait, Surface } from "../components/BusinessUI";

type PublicStaff = {
  company: string;
  name: string;
  department: string;
  links: PublicLink[];
  appearance?: StaffAppearance;
};

export function StaffProfileCard({
  data,
  address,
}: {
  data: PublicStaff;
  address: string;
}) {
  return (
    <Surface className="mx-auto w-full max-w-sm items-center gap-1 px-5 py-7 text-center [overflow-wrap:anywhere]">
      <p className="mb-5 flex max-w-full items-center gap-2 text-sm font-semibold">
        <img className="size-6" src="/Abio-logo.png" alt="Abio" />
        {data.company}
      </p>
      <Portrait name={data.name} className="size-16 text-xl" />
      <h1 className="mt-3 text-xl font-semibold tracking-tight">{data.name}</h1>
      <p className="text-sm text-muted-foreground">{data.department}</p>
      {data.links.length > 0 && (
        <nav
          aria-label="Profile links"
          className="mt-5 grid w-full min-w-0 gap-2.5"
        >
          {data.links.map((link, i) => (
            <a
              key={i + link.url}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-h-12 min-w-0 items-center gap-3 rounded-xl bg-muted/60 px-4 py-3 text-left text-[14px] font-medium hover:bg-primary/25 focus-visible:outline-2 focus-visible:outline-ring dark:bg-white/10 dark:hover:bg-primary/20"
            >
              <span className="grid size-5 shrink-0 place-items-center text-lg">
                {getPlatformIcon(link.platform)}
              </span>
              <span className="min-w-0 grow">{link.title}</span>
              <ArrowUpRight
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
              />
            </a>
          ))}
        </nav>
      )}
      <p className="mt-5 w-full border-t border-muted pt-4 text-xs text-muted-foreground">
        {address}
      </p>
    </Surface>
  );
}

export function StaffProfile({ handle }: { handle: string }) {
  const host = window.location.hostname;
  const { data, isPending, isError } = useQuery({
    queryKey: ["local-staff-profile", host, handle],
    retry: false,
    refetchOnWindowFocus: "always",
    refetchInterval: import.meta.env.DEV ? 3000 : false,
    queryFn: async (): Promise<PublicStaff | null> => {
      if (!import.meta.env.DEV || !/^[a-z0-9-]+$/.test(handle)) return null;
      const response = await fetch(
        "/__abio_demo/staff/" + encodeURIComponent(handle),
        {
          credentials: "omit",
          cache: "no-store",
        },
      );
      if (response.status === 404) return null;
      if (!response.ok) throw new Error("Staff preview unavailable");
      return response.json();
    },
  });
  if (isPending)
    return (
      <div className="grid min-h-dvh place-items-center">
        <Loader />
      </div>
    );
  if (isError)
    return (
      <p role="alert" className="p-6 text-center">
        Could not load the local staff profile. Check the development server and
        reload.
      </p>
    );
  if (!data) return <ProfileNotFoundPlaceholder />;
  return (
    <main className="grid min-h-dvh place-items-center bg-muted/40 px-4 py-8 font-sans">
      <StaffProfileCard
        data={data}
        address={window.location.host + "/" + handle}
      />
    </main>
  );
}
