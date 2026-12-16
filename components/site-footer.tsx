const AUTHOR = {
  name: "Azat Kashapov",
  website: "https://ufaboy.github.io/",
} as const;

const linkClass = "underline-offset-4 transition-colors hover:text-foreground hover:underline";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div className="flex flex-col gap-1" data-testid="footer-author">
          <p>
            Built by{" "}
            <a href={AUTHOR.website} className="font-medium text-foreground underline-offset-4 hover:underline" rel="author">
              {AUTHOR.name}
            </a>
          </p>
        </div>
        <div className="flex flex-col gap-1 sm:items-end">
          <p>
            Data from{" "}
            <a href="https://jsonplaceholder.typicode.com/" className={linkClass} target="_blank" rel="noreferrer">
              JSONPlaceholder
            </a>
          </p>
          <p>Next.js App Router · Cache Components</p>
        </div>
      </div>
    </footer>
  );
}
