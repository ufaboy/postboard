import { cn } from "cn";
import { LinkIcon } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
        "group/comment flex scroll-mt-20 gap-4 rounded-xl border p-4 transition-[opacity,box-shadow,background-color] duration-500",
        "target:bg-muted/50 target:ring-2 target:ring-ring",
        variant === "local" && "animate-in border-foreground/20 bg-muted/40 duration-300 fade-in",
        variant === "pending" && "border-dashed opacity-60",
      )}
    >
      <span
        aria-hidden
        className="grid size-9 shrink-0 place-items-center rounded-full font-mono text-xs font-semibold text-white"
        style={{ backgroundColor: `oklch(0.62 0.12 ${hue(email)})` }}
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
              onClick={() => copyAnchorLink(anchorId)}
            >
              <LinkIcon />
            </Button>
          )}
          {action && <div className="ml-auto">{action}</div>}
        </div>
        {title && (
          <h3 className="font-semibold leading-snug wrap-anywhere">
            {anchorId ? (
              <a href={`#${anchorId}`} className="underline-offset-4 hover:underline">
                {title}
              </a>
            ) : (
              title
            )}
          </h3>
        )}
        <p className="leading-relaxed whitespace-pre-line text-pretty wrap-anywhere text-foreground/90" data-testid="comment-body">{capitalize(body)}</p>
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

function hue(seed: string): number {
  let hash = 0;
  for (const char of seed.toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) % 360;
  return hash;
}
