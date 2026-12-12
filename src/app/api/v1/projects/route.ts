import { body, ok, respond, withUser } from "@/lib/api/http";
import { getApiUser } from "@/lib/auth/dal";
import { listProjects, parseFilters } from "@/lib/data/projects";
import { createProject } from "@/lib/services/projects";

// GET ?stage=&gov=&partner=&cap=&sort=match -> { projects, hasProfile }. Works signed in or not.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const filters = parseFilters(Object.fromEntries(url.searchParams));
  const user = await getApiUser(request);
  const { rows, hasProfile } = await listProjects(filters, user);
  return ok({ projects: rows, hasProfile });
}

// POST { title, summary, ..., milestones: [{ title, amount, condition }] } -> { id }. Owners only.
export async function POST(request: Request) {
  return withUser(request, async (u) => respond(await createProject(u, await body(request)), 201));
}
