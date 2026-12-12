import { err, ok } from "@/lib/api/http";
import { getApiUser } from "@/lib/auth/dal";
import { getProject } from "@/lib/data/projects";

// GET -> the project with milestones, badges, Q&A, interest totals and the caller's own state.
export async function GET(request: Request, ctx: RouteContext<"/api/v1/projects/[id]">) {
  const { id } = await ctx.params;
  const user = await getApiUser(request);
  const data = await getProject(id, user);
  if (!data) return err("notFound");
  const { project, ...rest } = data;
  const questions = project.questions.map((q) => ({
    id: q.id,
    body: q.body,
    answer: q.answer,
    answeredAt: q.answeredAt,
    createdAt: q.createdAt,
    asker: q.asker,
  }));
  const { ownerId: _ownerId, questions: _q, ...publicProject } = project;
  return ok({ project: { ...publicProject, questions }, ...rest });
}
