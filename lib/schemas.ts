import { z } from "zod";

export const postSchema = z.object({
  userId: z.number(),
  id: z.number(),
  title: z.string(),
  body: z.string(),
});

export const commentSchema = z.object({
  postId: z.coerce.number(),
  id: z.number(),
  name: z.string().optional(),
  email: z.string(),
  body: z.string(),
});

export const newCommentSchema = z.object({
  email: z.string().trim().pipe(z.email("Enter a valid email").max(254, "Email is too long")),
  body: z.string().trim().min(10, "Comment must be at least 10 characters").max(2000, "Comment is too long"),
});

export type Post = z.infer<typeof postSchema>;
export type Comment = z.infer<typeof commentSchema>;
export type NewComment = z.infer<typeof newCommentSchema>;
export type NewCommentField = keyof NewComment;
export type FieldErrors = Partial<Record<NewCommentField, string>>;

export type PostPreview = Pick<Post, "id" | "userId" | "title"> & { snippet: string; commentCount: number | null };

export type PostPreviewPage = { posts: PostPreview[]; total: number | null; hasMore: boolean };

export function toFieldErrors(error: z.ZodError<NewComment>): FieldErrors {
  const flat = z.flattenError(error).fieldErrors;
  return {
    email: flat.email?.[0],
    body: flat.body?.[0],
  };
}
