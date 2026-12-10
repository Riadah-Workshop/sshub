import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NewProjectForm } from "@/components/new-project-form";
import { requireRole } from "@/lib/auth/dal";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/config";

export default function NewProjectPage({ params }: PageProps<"/[lang]/projects/new">) {
  return (
    <Suspense fallback={<div className="mx-[5%] my-10 h-[70vh] animate-pulse rounded-3xl bg-white" aria-hidden />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, ["OWNER"]);
  const dict = await getDictionary(lang);
  return (
    <main className="flex justify-center px-[5%] py-10">
      <div className="flex w-full max-w-[900px] flex-col gap-4">
        <h1 className="m-0 text-[clamp(26px,3vw,34px)] font-bold">{dict.newProject.title}</h1>
        <p className="m-0 leading-[1.9] text-slate-2">{dict.newProject.intro}</p>
        <NewProjectForm lang={lang} t={dict.newProject} labels={dict.labels} errors={dict.auth.errors} premises={dict.project.premisesValue} />
      </div>
    </main>
  );
}
