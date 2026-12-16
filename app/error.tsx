"use client";

import { RotateCwIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 text-center">
      <p aria-hidden className="font-serif text-5xl leading-none text-brand">§</p>
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-balance">The board is unreachable</h1>
      <p className="font-serif text-lg text-muted-foreground text-pretty">JSONPlaceholder did not answer in time. Give it another try.</p>
      <Button variant="outline" className="rounded-full bg-transparent" onClick={reset}>
        <RotateCwIcon />
        Try again
      </Button>
    </main>
  );
}
