import { cn } from "cn";
import { LinkIcon } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { markInteractive } from "@/lib/mark-interactive";
import { capitalize, initials } from "@/lib/text";

type CommentItemProps = {
  name?: string;
  email: string;
  body: string;
  variant?: "remote" | "local" | "pending";
  action?: React.ReactNode;
  anchorId?: string;
};

async function copyAnchorLink(anchorId: string) {
  const url = `${window.location.origin}${window.location.pathname}#${anchorId}`;
  window.location.hash = anchorId;
  try {
    await navigator.clipboard.writeText(url);
    toast.success("Link copied", { description: url });
  } catch {
    toast.error("Could not copy the link");
  }
}

export function CommentItem({ name, email, body, variant = "remote", action, anchorId }: CommentItemProps) {
  const title = name ? capitalize(name) : null;

  return (
    <li
      id={anchorId}
      data-testid="comment"
      data-variant={variant}
      ref={variant === "pending" ? (node) => node?.scrollIntoView({ block: "nearest", behavior: "smooth" }) : undefined}
      className={cn(
        "group/comment relative -mx-3 flex scroll-mt-20 gap-4 rounded-md px-3 py-6 transition-[opacity,box-shadow,background-color] duration-500 sm:-mx-4 sm:px-4",
        "not-first:before:absolute not-first:before:inset-x-3 not-first:before:top-0 not-first:before:h-px not-first:before:bg-border sm:not-first:before:inset-x-4",
        "target:bg-brand/8 target:ring-1 target:ring-brand/40",
        variant === "local" && "animate-in bg-muted/60 shadow-[inset_3px_0_0_var(--brand)] duration-300 fade-in",
        variant === "pending" && "opacity-60",
      )}
    >
      <span
        aria-hidden
        className="grid size-9 shrink-0 place-items-center rounded-full font-serif text-sm font-semibold text-white"
        style={{ backgroundColor: `oklch(0.58 0.08 ${hue(email)})` }}
      >
        {initials(email) || "?"}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex min-h-9 flex-wrap items-center gap-x-2 gap-y-1">
          <Author email={email} />
          {variant === "local" && <Badge variant="outline">Only visible to you</Badge>}
          {variant === "pending" && <Badge variant="outline">Sending…</Badge>}
          {anchorId && (
            <Button
              variant="ghost"
              size="icon-xs"
              className="ml-auto opacity-0 group-hover/comment:opacity-100 focus-visible:opacity-100 max-sm:opacity-100"
              aria-label={title ? `Copy link to “${title}”` : "Copy link to this comment"}
              ref={markInteractive}
              onClick={() => copyAnchorLink(anchorId)}
            >
              <LinkIcon />
            </Button>
          )}
          {action && <div className="ml-auto">{action}</div>}
        </div>
        {title && (
          <h3 className="font-serif text-lg leading-snug font-semibold wrap-anywhere">
            {anchorId ? (
              <a href={`#${anchorId}`} className="decoration-brand/60 underline-offset-4 hover:underline">
                {title}
              </a>
            ) : (
              title
            )}
          </h3>
        )}
        <p
          className="font-serif text-[1.05rem] leading-relaxed whitespace-pre-line text-pretty wrap-anywhere text-foreground/90"
          data-testid="comment-body"
        >{capitalize(body)}</p>
      </div>
    </li>
  );
}

function Author({ email }: { email: string }) {
  const address = email.toLowerCase();
  const at = address.lastIndexOf("@");
  const [user, domain] = at > 0 ? [address.slice(0, at), address.slice(at)] : [address, ""];

  return (
    <a
      href={`mailto:${address}`}
      className="min-w-0 truncate text-sm underline-offset-4 hover:underline"
      title={address}
      data-testid="comment-author"
    >
      <span className="font-medium text-foreground">{user}</span>
      <span className="text-muted-foreground">{domain}</span>
    </a>
  );
}

const WARM_HUES = [20, 40, 60, 85, 140, 175, 210, 330];

function hue(seed: string): number {
  let hash = 0;
  for (const char of seed.toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  return WARM_HUES[hash % WARM_HUES.length]!;
}
