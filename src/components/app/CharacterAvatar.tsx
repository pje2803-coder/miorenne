import { resolveAvatar } from "@/lib/avatars";
import { cn } from "@/lib/utils";

export function CharacterAvatar({
  avatar,
  name,
  className,
}: {
  avatar: string;
  name: string;
  className?: string;
}) {
  const src = resolveAvatar(avatar);
  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-full bg-accent ring-1 ring-border",
        className,
      )}
    >
      {src ? (
        <img src={src} alt={name} className="size-full object-cover" loading="lazy" />
      ) : (
        <span className="flex size-full items-center justify-center font-display text-accent-foreground">
          {name.slice(0, 1)}
        </span>
      )}
    </div>
  );
}
