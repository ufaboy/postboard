import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { routes } from "@/lib/routes";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 text-center">
      <p className="font-mono text-sm text-muted-foreground">404</p>
      <h1 className="text-3xl font-semibold tracking-tight">This page is not on the board</h1>
      <p className="text-muted-foreground">
        Posts live at addresses like <code className="font-mono">/post-1</code> and their discussions at{" "}
        <code className="font-mono">/post-1-comments</code>.
      </p>
      <Link href={routes.home()} className={buttonVariants({ variant: "outline" })}>
        Back to all posts
      </Link>
    </main>
  );
}
