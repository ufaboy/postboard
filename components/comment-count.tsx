"use client";

import { useLocalComments } from "@/lib/local-comments";
import { countLabel } from "@/lib/text";

export function CommentCount({ postId, serverCount }: { postId: number; serverCount: number }) {
  const local = useLocalComments(postId);
  return countLabel(serverCount + local.length, "comment");
}
