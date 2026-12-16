import { createServer, type ServerResponse } from "node:http";

const posts = Array.from({ length: 100 }, (_, index) => ({
  id: index + 1,
  userId: Math.floor(index / 10) + 1,
  title: index === 0 ? "sunt aut facere repellat provident occaecati excepturi optio reprehenderit" : `Story ${index + 1}`,
  body: `This is the opening paragraph of story ${index + 1}.\nA second paragraph gives the reader enough text to try the full article and the feed preview.`,
}));

function send(response: ServerResponse, status: number, data: unknown) {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(data));
}

createServer(async (request, response) => {
  const { pathname, searchParams } = new URL(request.url ?? "/", "http://localhost");
  if (request.method === "GET" && pathname === "/posts") {
    const start = Number(searchParams.get("_start") ?? 0);
    const limit = Number(searchParams.get("_limit") ?? posts.length);
    response.setHeader("X-Total-Count", posts.length);
    return send(response, 200, posts.slice(start, start + limit));
  }

  const match = /^\/posts\/(\d+)(\/comments)?$/.exec(pathname);
  const post = match && posts[Number(match[1]) - 1];
  if (!match || !post) return send(response, 404, {});
  if (request.method === "GET") {
    if (!match[2]) return send(response, 200, post);
    const comments = Array.from({ length: 5 }, (_, index) => {
      const id = (post.id - 1) * 5 + index + 1;
      return {
        id,
        postId: post.id,
        name: `Reply number ${id}`,
        email: `reader${id}@example.com`,
        body: `Here is a reader's response to article ${post.id}.\nThis is the second line of comment ${id}.`,
      };
    });
    return send(response, 200, comments);
  }

  if (request.method === "POST" && match[2]) {
    let body = "";
    request.setEncoding("utf8");
    for await (const chunk of request) body += chunk;
    try {
      const input = JSON.parse(body);
      if (input.email === "unavailable@example.com") return send(response, 503, {});
      return send(response, 201, { ...input, postId: post.id, id: 501 });
    } catch {
      return send(response, 400, {});
    }
  }
  send(response, 405, {});
}).listen(Number(process.argv[2]), "127.0.0.1");
