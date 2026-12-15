import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/config";

export default async function AccountDeletedPage({ params }: PageProps<"/[lang]/account/deleted">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <main className="flex justify-center px-[5%] py-12">
      <div className="flex w-full max-w-[440px] flex-col gap-5 rounded-3xl border border-line bg-white p-7">
        <h1 className="m-0 text-3xl font-bold">{dict.account.delete.done}</h1>
        <p className="m-0 text-[15px] text-slate">{dict.email.accountDeleted.bye}</p>
        <Link href={`/${lang}`} className="font-semibold text-navy underline">
          SShub
        </Link>
      </div>
    </main>
  );
}
