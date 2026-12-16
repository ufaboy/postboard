"use client";

import { useActionState, useOptimistic } from "react";
import { Loader2Icon, SendIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { addComment } from "@/app/actions";
import { CommentItem } from "@/components/comment-item";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { removeLocalComment, saveLocalComment, useLocalComments, type StoredComment } from "@/lib/local-comments";
import { rememberEmail, useRememberedEmail } from "@/lib/remembered-email";
import { markInteractive } from "@/lib/mark-interactive";
import { countLabel } from "@/lib/text";
import { newCommentSchema, toFieldErrors, type Comment, type FieldErrors, type NewComment } from "@/lib/schemas";

type PendingComment = StoredComment & { pending?: true };

type FormState = {
  values: Omit<NewComment, "email"> & { email?: string };
  fieldErrors: FieldErrors;
};

const INITIAL_STATE: FormState = { values: { body: "" }, fieldErrors: {} };

function readValues(formData: FormData): NewComment {
  return {
    email: String(formData.get("email") ?? ""),
    body: String(formData.get("body") ?? ""),
  };
}

export function CommentsSection({ postId, initialComments }: { postId: number; initialComments: Comment[] }) {
  const saved = useLocalComments(postId);
  const rememberedEmail = useRememberedEmail();
  const [local, addPending] = useOptimistic<PendingComment[], PendingComment>(saved, (current, comment) =>
    current.some(({ key }) => key === comment.key) ? current : [...current, comment],
  );

  const [state, formAction, isPending] = useActionState(async (_: FormState, formData: FormData) => {
    const values = readValues(formData);
    const parsed = newCommentSchema.safeParse(values);
    if (!parsed.success) return { values, fieldErrors: toFieldErrors(parsed.error) };

    const key = crypto.randomUUID();
    addPending({ ...parsed.data, postId, id: 0, key, createdAt: Date.now(), pending: true });

    const result = await addComment(postId, parsed.data).catch(() => null);
    if (!result || result.status === "error") {
      toast.error(result?.message ?? "Could not send the comment. Please try again.");
      return { values, fieldErrors: result?.fieldErrors ?? {} };
    }

    const persisted = saveLocalComment(postId, { ...result.comment, key, createdAt: Date.now() });
    rememberEmail(parsed.data.email);
    if (persisted) {
      toast.success("Comment published", {
        description: "JSONPlaceholder does not store it, so it is kept in this browser.",
      });
    } else {
      toast.warning("Comment published, but not saved", {
        description: "This browser does not let the site store data, so the comment disappears after a reload.",
      });
    }
    return { values: { ...INITIAL_STATE.values, email: parsed.data.email }, fieldErrors: {} };
  }, INITIAL_STATE);

  const total = initialComments.length + local.length;

  return (
    <div className="flex flex-col gap-12">
      <section aria-labelledby="comments-heading" className="flex flex-col gap-2">
        <h2
          id="comments-heading"
          className="rule-double pt-4 font-serif text-2xl font-semibold tracking-tight"
          data-testid="comments-count"
        >
          {countLabel(total, "comment")}
        </h2>
        <ul className="flex flex-col">
          {initialComments.map((comment) => (
            <CommentItem key={comment.id} {...comment} anchorId={`comment-${comment.id}`} />
          ))}
          {local.map((comment) => (
            <CommentItem
              key={comment.key}
              name={comment.name}
              email={comment.email}
              body={comment.body}
              variant={comment.pending ? "pending" : "local"}
              action={
                comment.pending ? null : (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Remove my comment"
                    onClick={() => {
                      if (!removeLocalComment(postId, comment.key)) {
                        toast.error("Could not remove the comment from this browser. Please try again.");
                      }
                    }}
                  >
                    <XIcon />
                  </Button>
                )
              }
            />
          ))}
        </ul>
      </section>

      <section aria-labelledby="new-comment-heading" className="flex flex-col gap-6 rounded-lg border bg-card p-5 sm:p-7">
        <div className="flex flex-col gap-1">
          <h2 id="new-comment-heading" className="font-serif text-2xl font-semibold tracking-tight">
            Leave a comment
          </h2>
          <p className="text-sm text-muted-foreground">Your comment is sent to JSONPlaceholder and shown right here.</p>
        </div>
        <form action={formAction} noValidate className="flex flex-col gap-4" aria-busy={isPending}>
          <div className="sm:max-w-sm">
            <Field label="Email" name="email" error={state.fieldErrors.email}>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                spellCheck={false}
                autoCapitalize="off"
                defaultValue={state.values.email ?? rememberedEmail ?? ""}
                aria-invalid={Boolean(state.fieldErrors.email)}
                aria-describedby={state.fieldErrors.email ? "email-error" : undefined}
                placeholder="you@example.com"
                required
              />
            </Field>
          </div>
          <Field label="Comment" name="body" error={state.fieldErrors.body}>
            <div className="relative">
              <Textarea
                id="body"
                name="body"
                rows={4}
                defaultValue={state.values.body}
                autoComplete="off"
                aria-invalid={Boolean(state.fieldErrors.body)}
                aria-describedby={state.fieldErrors.body ? "body-error" : undefined}
                placeholder="Share your thoughts…"
                maxLength={2000}
                required
                onKeyDown={submitOnModEnter}
                className="max-h-80 min-h-32 resize-none pb-12 font-serif text-base"
              />
              <Button
                ref={markInteractive}
                type="submit"
                size="sm"
                className="absolute right-2 bottom-2 rounded-full px-3"
                disabled={isPending}
                title="Send (Ctrl+Enter, ⌘+Enter on Mac)"
                aria-keyshortcuts="Control+Enter Meta+Enter"
              >
                {isPending ? <Loader2Icon className="animate-spin" /> : <SendIcon />}
                {isPending ? "Sending…" : "Send"}
              </Button>
            </div>
          </Field>
        </form>
      </section>
    </div>
  );
}

function Field({
  label,
  name,
  error,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={name}>{label}</Label>
      {children}
      {error && (
        <p id={`${name}-error`} className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function submitOnModEnter(event: React.KeyboardEvent<HTMLTextAreaElement>) {
  if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey) || event.nativeEvent.isComposing) return;
  event.preventDefault();
  event.currentTarget.form?.requestSubmit();
}
