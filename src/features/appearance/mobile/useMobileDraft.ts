import { useEffect, useRef, useState } from "react";
import { useBlocker } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { updatePreferences, uploadWallpaperImage } from "../api/appearance.api";
import type {
  AppearancePayload,
  CornerConfig,
  FontConfig,
  WallpaperConfig,
} from "../types";
import { useAuthStore } from "@/features/auth/store/auth-store";
import {
  updateProfile,
  updateProfileAvatar,
} from "@/features/profile/api/profile.api";
import { updateLink } from "@/features/links/api/links.api";
import type { Link } from "@/features/links/types";
import type { PhoneDisplayProfile } from "@/shared/hooks/usePhoneDisplayProps";
import { getApiErrorMessage } from "@/shared/lib/api-error";
import { validateImage } from "@/shared/lib/image-upload";
import { queryKeys } from "@/shared/lib/query-keys";
import { toast } from "@/shared/lib/toast";

export type Draft = {
  profile: PhoneDisplayProfile;
  links: Link[];
  font: FontConfig;
  corner: CornerConfig;
  wallpaper: WallpaperConfig;
  theme: string | null;
};
export type Editor = ReturnType<typeof useMobileDraft>;
export function initialDraft(
  settings: AppearancePayload,
  profile: PhoneDisplayProfile,
  links: Link[],
): Draft {
  return {
    profile,
    links,
    font: settings.font_config ?? { name: "Inter" },
    corner: settings.corner_config ?? { type: "curved" },
    wallpaper: settings.wallpaper_config ?? {
      type: "fill",
      backgroundColor: "#331400",
    },
    theme: settings.selected_theme ?? null,
  };
}

function preferences(d: Draft) {
  return {
    font_config: d.font,
    corner_config: d.corner,
    wallpaper_config: d.wallpaper,
    selected_theme: d.theme,
  };
}
function same(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function useMobileDraft(initial: Draft) {
  const client = useQueryClient();
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [past, setPast] = useState<Draft[]>([]);
  const [future, setFuture] = useState<Draft[]>([]);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const group = useRef({ key: "", at: 0 });
  const uploads = useRef(new WeakMap<File, string>());
  const files = useRef(new Map<string, File>());
  const dirty = !same(saved, draft);
  useBlocker({
    shouldBlockFn: () =>
      lock.current ||
      (dirty &&
        !window.confirm("Leave without saving your appearance changes?")),
    enableBeforeUnload: () => dirty || lock.current,
  });
  useEffect(() => {
    const pool = files.current;
    return () => {
      for (const url of pool.keys()) URL.revokeObjectURL(url);
      pool.clear();
    };
  }, []);
  useEffect(() => {
    const keep = new Set(
      [saved, draft, ...past, ...future].flatMap((item) => [
        item.profile.avatarUrl,
        item.wallpaper.image,
      ]),
    );
    for (const url of files.current.keys())
      if (!keep.has(url)) {
        URL.revokeObjectURL(url);
        files.current.delete(url);
      }
  }, [draft, saved, past, future]);
  function edit(patch: Partial<Draft>, key = "") {
    if (lock.current) return;
    const next = { ...draft, ...patch };
    if (same(next, draft)) return;
    if (!("theme" in patch) && (patch.font || patch.corner || patch.wallpaper))
      next.theme = null;
    const at = Date.now();
    if (!key || key !== group.current.key || at - group.current.at > 550)
      setPast((items) => [...items.slice(-49), draft]);
    group.current = { key, at };
    setFuture([]);
    setDraft(next);
  }
  function history(forward: boolean) {
    const from = forward ? future : past;
    const next = from.at(-1);
    if (!next || lock.current) return;
    group.current.key = "";
    if (forward) {
      setPast([...past, draft]);
      setFuture(from.slice(0, -1));
    } else {
      setFuture([...future, draft]);
      setPast(from.slice(0, -1));
    }
    setDraft(next);
  }
  function stage(file: File, kind: "avatar" | "wallpaper") {
    try {
      validateImage(file);
      const url = URL.createObjectURL(file);
      files.current.set(url, file);
      if (kind === "avatar")
        edit({ profile: { ...draft.profile, avatarUrl: url } });
      else edit({ wallpaper: { type: "image", image: url } });
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }
  // These endpoints commit separately. Keep a checkpoint after each successful
  // write so retrying a failure only submits the remaining differences.
  async function save() {
    if (!dirty || lock.current) return;
    if (
      draft.profile.displayName !== saved.profile.displayName &&
      !draft.profile.displayName.trim()
    ) {
      toast.error("Enter a display name in Header.");
      return;
    }
    lock.current = true;
    setBusy(true);
    let checkpoint = saved;
    let pending = draft;
    const username = draft.profile.username;
    try {
      const fields: Partial<
        Pick<PhoneDisplayProfile, "displayName" | "location" | "bio">
      > = {};
      for (const field of ["displayName", "bio", "location"] as const) {
        if (draft.profile[field] !== saved.profile[field])
          fields[field] = draft.profile[field].trim();
      }
      if (Object.keys(fields).length) {
        const { data } = await updateProfile(fields);
        const user = useAuthStore.getState().user;
        const displayName =
          data.user?.name ?? fields.displayName ?? draft.profile.displayName;
        if (user) {
          const next = {
            ...user,
            name: displayName,
            profile: { ...user.profile, ...data },
          };
          useAuthStore.getState().setUser(next);
          client.setQueryData(queryKeys.user, next);
        }
        const applied = { ...fields, displayName };
        checkpoint = {
          ...checkpoint,
          profile: { ...checkpoint.profile, ...applied },
        };
        pending = { ...pending, profile: { ...pending.profile, ...applied } };
      }
      const avatar = files.current.get(draft.profile.avatarUrl ?? "");
      if (avatar) {
        const { data } = await updateProfileAvatar(avatar);
        const user = useAuthStore.getState().user;
        if (user) {
          const next = { ...user, profile: { ...user.profile, ...data } };
          useAuthStore.getState().setUser(next);
          client.setQueryData(queryKeys.user, next);
        }
        checkpoint = {
          ...checkpoint,
          profile: { ...checkpoint.profile, avatarUrl: data.avatarUrl },
        };
        pending = {
          ...pending,
          profile: { ...pending.profile, avatarUrl: data.avatarUrl },
        };
      }
      for (const link of draft.links) {
        if (
          saved.links.find((l) => l.id === link.id)?.isVisible ===
          link.isVisible
        )
          continue;
        await updateLink(link.id, { isVisible: link.isVisible });
        checkpoint = {
          ...checkpoint,
          links: checkpoint.links.map((l) => (l.id === link.id ? link : l)),
        };
        client.setQueryData<Link[]>(queryKeys.links, (list) =>
          list?.map((l) =>
            l.id === link.id ? { ...l, isVisible: link.isVisible } : l,
          ),
        );
      }
      if (!same(preferences(saved), preferences(draft))) {
        const payload = preferences(draft);
        const image = draft.wallpaper.image;
        const wallpaperFile =
          typeof image === "string" ? files.current.get(image) : undefined;
        if (wallpaperFile) {
          let url = uploads.current.get(wallpaperFile);
          if (!url) {
            const upload = await uploadWallpaperImage(wallpaperFile);
            url = upload.data.url;
            uploads.current.set(wallpaperFile, url);
          }
          payload.wallpaper_config = { type: "image", image: url };
        } else if (image && typeof image === "object") {
          payload.wallpaper_config = { type: "image", image: image.url };
        }
        const { data } = await updatePreferences(payload);
        client.setQueryData(queryKeys.settings, data);
        pending = { ...pending, wallpaper: payload.wallpaper_config };
      }
      checkpoint = pending;
      toast.success("Changes saved");
    } catch (error) {
      toast.error(
        checkpoint === saved
          ? "Could not save changes"
          : "Some changes saved. Retry the rest.",
        { description: getApiErrorMessage(error) },
      );
    } finally {
      if (checkpoint !== saved) {
        setPast([]);
        setFuture([]);
        group.current.key = "";
        setSaved(checkpoint);
        setDraft(pending);
        if (username)
          void client.invalidateQueries({
            queryKey: queryKeys.userProfile(username),
          });
      }
      lock.current = false;
      setBusy(false);
    }
  }
  return {
    draft,
    edit,
    history,
    stage,
    save,
    busy,
    dirty,
    canUndo: !!past.length,
    canRedo: !!future.length,
  };
}

export const tools = [
  "Themes",
  "Header",
  "Wallpaper",
  "Text",
  "Buttons",
  "Colors",
] as const;
export type Tool = (typeof tools)[number];
