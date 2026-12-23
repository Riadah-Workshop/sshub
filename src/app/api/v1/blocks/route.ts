import { body, respond, withUser } from "@/lib/api/http";
import { blockAuthor, listBlocks } from "@/lib/services/moderation";

// GET -> { blocks: [{ id, username, country, createdAt }] }, the people the caller blocked.
export async function GET(request: Request) {
  return withUser(request, async (u) => respond(await listBlocks(u)));
}

// POST { projectId } or { questionId } -> blocks the project's owner or the question's asker.
export async function POST(request: Request) {
  return withUser(request, async (u) => respond(await blockAuthor(u, await body(request)), 201));
}
