"use client";

import { RotateCwIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">The board is unreachable</h1>
      <p className="text-muted-foreground">JSONPlaceholder did not answer in time. Give it another try.</p>
      <Button variant="outline" onClick={reset}>
        <RotateCwIcon />
        Try again
      </Button>
    </main>
  );
}
