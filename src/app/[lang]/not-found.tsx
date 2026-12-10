import Link from "next/link";

// Shown for unknown projects and pages. Kept bilingual because the locale isn't available here.
export default function NotFound() {
  return (
    <main className="flex flex-col items-center gap-4 px-[5%] py-20 text-center">
      <h1 className="m-0 text-3xl font-bold">الصفحة غير موجودة</h1>
      <p className="m-0 text-slate">Page not found</p>
      <Link href="/" className="rounded-full bg-navy px-6 py-3 font-semibold text-white">
        SShub
      </Link>
    </main>
  );
}
