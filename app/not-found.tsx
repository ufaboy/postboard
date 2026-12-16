import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { routes } from "@/lib/routes";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 text-center">
      <p className="font-serif text-7xl leading-none font-semibold text-brand">404</p>
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-balance">This page is not on the board</h1>
      <p className="font-serif text-lg text-muted-foreground text-pretty">
        Posts live at addresses like <code className="font-mono">/post-1</code> and their discussions at{" "}
        <code className="font-mono">/post-1-comments</code>.
      </p>
      <Link href={routes.home()} className={buttonVariants({ variant: "outline", className: "rounded-full bg-transparent" })}>
        Back to all posts
      </Link>
    </main>
  );
}
