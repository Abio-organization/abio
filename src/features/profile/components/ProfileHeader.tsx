import { Dialog } from "@base-ui/react/dialog";
import {
  Camera,
  MapPin,
  Pencil,
  User as UserIcon,
  X,
} from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type FormEvent,
} from "react";

import type { User } from "@/features/auth/types";
import {
  useUpdateProfile,
  useUpdateProfileAvatar,
} from "@/features/profile/hooks/use-profile";
import { getApiErrorMessage } from "@/shared/lib/api-error";
import { VerificationSeal } from "@/shared/components/VerificationSeal";
import { toast } from "@/shared/lib/toast";
import { LocationInput } from "./LocationInput";

function profileFields(user: User) {
  return {
    displayName: user.name,
    bio: user.profile?.bio ?? "",
    location: user.profile?.location ?? "",
  };
}

interface ProfileHeaderProps {
  user: User;
  stats?: { clicks: number; live: number };
  onShare: () => void;
}

export function ProfileHeader({ user, stats }: ProfileHeaderProps) {
  const header = useRef<HTMLDivElement>(null);
  const update = useUpdateProfile();
  const upload = useUpdateProfileAvatar();
  const fileInput = useRef<HTMLInputElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(() => profileFields(user));
  const avatar = avatarPreview ?? user.profile?.avatarUrl;
  const { username, bio, location } = user.profile ?? {};

  // Reuse the short-screen scroll behaviour when a tall header would crowd out the links.
  useLayoutEffect(() => {
    const node = header.current;
    const column = node?.parentElement;
    if (!node || !column) return;
    const measure = () => {
      node.toggleAttribute(
        "data-tall",
        column.clientHeight - node.offsetHeight < 270,
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    observer.observe(column);
    measure();
    return () => observer.disconnect();
  }, []);

  useEffect(
    () => () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    },
    [avatarPreview],
  );

  function changeAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must be less than 5MB");
      return;
    }
    setAvatarPreview(URL.createObjectURL(file));
    upload.mutate(file, {
      onSuccess: () => toast.success("Avatar updated"),
      onError: (error) =>
        toast.error("Could not update avatar", {
          description: getApiErrorMessage(error),
        }),
      onSettled: () => setAvatarPreview(null),
    });
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.displayName.trim() || update.isPending) return;
    const saved = profileFields(user);
    const changes: Partial<typeof draft> = {};
    for (const key of ["displayName", "bio", "location"] as const) {
      if (draft[key] !== saved[key] && draft[key].trim() !== saved[key])
        changes[key] = draft[key].trim();
    }
    if (!Object.keys(changes).length) {
      setEditing(false);
      return;
    }
    update.mutate(changes, {
      onSuccess: () => {
        setEditing(false);
        toast.success("Profile updated");
      },
      onError: (error) =>
        toast.error("Could not update profile", {
          description: getApiErrorMessage(error),
        }),
    });
  }

  const nameStyle = {
    "--name-length": Math.max(7, Array.from(user.name).length),
  } as CSSProperties;
  return (
    <div className="ab-overlap" ref={header}>
      <div className="ov-band" aria-hidden="true" />
      <div className="ov-identity">
        <h2 style={nameStyle}>{user.name}</h2>
        {(username || user.isVerified) && (
          <span className="ov-handle">
            {username && `/${username}`}
            {user.isVerified && (
              <VerificationSeal
                caption="VERIFIED"
                label="Verified"
                className="ov-verified"
              />
            )}
          </span>
        )}
      </div>
      <div className="ov-photo">
        <label className="ov-portrait" title="Change photo">
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            hidden
            disabled={upload.isPending || update.isPending}
            onChange={changeAvatar}
          />
          {avatar ? (
            <img src={avatar} alt={user.name} />
          ) : (
            <UserIcon aria-hidden="true" />
          )}
        </label>
        {/* <button
          type="button"
          className="ov-camera"
          aria-label="Change photo"
          title="Change photo"
          disabled={upload.isPending || update.isPending}
          aria-busy={upload.isPending}
          onClick={() => fileInput.current?.click()}
        >
          <Camera aria-hidden="true" />
        </button> */}
      </div>
      <p className={bio ? "ov-bio" : "ov-bio ov-placeholder"}>
        {bio || "Add a short bio"}
      </p>
      <div className="ov-chips">
        <button
          type="button"
          className="ov-location"
          title={location || "Add location"}
          disabled={upload.isPending}
          onClick={() => {
            setDraft(profileFields(user));
            setEditing(true);
          }}
        >
          <MapPin aria-hidden="true" />
          <span>{location || "Add location"}</span>
        </button>
        {/* {stats && (
          <>
            <span className="ov-stat">
              <strong>{stats.clicks.toLocaleString()}</strong>{" "}
              {stats.clicks === 1 ? "click" : "clicks"}
            </span>
            <span className="ov-stat">
              <strong>{stats.live.toLocaleString()}</strong>{" "}
              <span className="ov-links-word">
                {stats.live === 1 ? "link" : "links"}{" "}
              </span>
              live
            </span>
          </>
        )} */}
      </div>
      <Dialog.Root
        open={editing}
        onOpenChange={(open) => {
          if (update.isPending) return;
          if (open) setDraft(profileFields(user));
          setEditing(open);
        }}
      >
        <div className="ov-actions">
          {/* <button
            type="button"
            aria-label="Share profile"
            title="Share profile"
            aria-haspopup="dialog"
            disabled={!username}
            onClick={onShare}
          >
            <Share aria-hidden="true" />
          </button> */}
          <Dialog.Trigger
            disabled={upload.isPending}
            aria-label="Edit profile"
            title="Edit profile"
          >
            <Pencil aria-hidden="true" />
            <span>Edit profile</span>
          </Dialog.Trigger>
        </div>
        <Dialog.Portal>
          <Dialog.Backdrop className="ab-profile-shade" />
          <Dialog.Popup className="ab-profile-popup" initialFocus={nameInput}>
            <div className="pophead">
              <Dialog.Title>Edit profile</Dialog.Title>
              <Dialog.Close aria-label="Close" disabled={update.isPending}>
                <X />
              </Dialog.Close>
            </div>
            <form onSubmit={save}>
              <label>
                Name
                <input
                  ref={nameInput}
                  maxLength={100}
                  required
                  value={draft.displayName}
                  onChange={(e) =>
                    setDraft({ ...draft, displayName: e.target.value })
                  }
                />
              </label>
              <label>
                Bio
                <textarea
                  rows={2}
                  maxLength={30}
                  value={draft.bio}
                  onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                />
              </label>
              <LocationInput
                searchAfterTyping
                value={draft.location}
                onChange={(value) => setDraft({ ...draft, location: value })}
              />
              <button
                className="emphasis"
                type="submit"
                disabled={update.isPending || !draft.displayName.trim()}
              >
                {update.isPending ? "Saving…" : "Save changes"}
              </button>
            </form>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
