import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Breadcrumb, BreadcrumbItem, BreadcrumbList } from "@/components/ui/breadcrumb";
import { routes } from "@/lib/routes";

export function SiteHeader({ breadcrumbs }: { breadcrumbs: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-backdrop-filter:bg-background/70">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap">
            <BreadcrumbItem className="shrink-0">
              <Link href={routes.home()} className="flex items-center gap-2.5 text-foreground">
                <span className="grid size-7 place-items-center rounded-sm bg-brand font-serif text-lg leading-none font-semibold text-background">
                  P
                </span>
                <span className="font-serif text-xl font-semibold tracking-tight max-sm:sr-only">Postboard</span>
              </Link>
            </BreadcrumbItem>
            {breadcrumbs}
          </BreadcrumbList>
        </Breadcrumb>
        <ThemeToggle />
      </div>
    </header>
  );
}
