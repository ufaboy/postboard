import assert from "node:assert/strict";
import test from "node:test";

async function get(path: string) {
  const response = await fetch(`https://jsonplaceholder.typicode.com${path}`, {
    signal: AbortSignal.timeout(8000),
  });
  assert.equal(response.status, 200, path);
  return response.json();
}

test("JSONPlaceholder returns consistent posts and comments", async () => {
  const posts = await get("/posts?_start=0&_limit=2");
  assert.ok(Array.isArray(posts));
  assert.equal(posts.length, 2);
  const { id } = posts[0];
  assert.ok(Number.isInteger(id));
  const post = await get(`/posts/${id}`);
  assert.deepEqual(post, posts[0]);
  const comments = await get(`/posts/${id}/comments`);
  assert.ok(Array.isArray(comments) && comments.length > 0);
  for (const comment of comments) {
    assert.equal(comment.postId, id);
    assert.equal(typeof comment.body, "string");
    assert.equal(typeof comment.email, "string");
  }
});
