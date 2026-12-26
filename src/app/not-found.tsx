import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-12 text-center">
      <div className="surface-paper rounded-3xl p-8">
        <p className="text-sm font-semibold text-[#9F8145]">404</p>
        <h1 className="mt-2 font-display-ar text-2xl font-bold text-[#173D32]">
          الصفحة غير موجودة
        </h1>
        <p className="mt-2 text-xs text-[#5C6660]">
          الرابط الذي تبحث عنه غير متاح حاليًا.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex rounded-xl bg-[#173D32] px-5 py-2.5 text-sm font-semibold text-[#F8F6EF]"
        >
          العودة إلى الرئيسية
        </Link>
      </div>
    </div>
  );
}
