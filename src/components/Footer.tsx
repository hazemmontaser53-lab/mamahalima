import Link from "next/link";
import { APP_DEDICATION, APP_SLOGAN } from "@/lib/constants";
import { OrnamentDivider } from "./OrnamentDivider";

export function Footer() {
  return (
    <footer className="mx-auto mt-6 w-full max-w-3xl px-4 pb-24 pt-6 text-center md:pb-10">
      <OrnamentDivider tone="muted" className="mb-5" />
      <p className="font-display-ar text-sm leading-relaxed text-[#173D32]">{APP_SLOGAN}</p>
      <p className="mt-1.5 text-xs text-[#5C6660]">{APP_DEDICATION}</p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-[#5C6660]">
        <Link href="/quran" className="hover:text-[#173D32]">
          المصحف الشريف
        </Link>
        <Link href="/khatma" className="hover:text-[#173D32]">
          الختمة الجماعية
        </Link>
        <Link href="/duas" className="hover:text-[#173D32]">
          الأدعية
        </Link>
        <Link href="/report" className="hover:text-[#173D32]">
          الإبلاغ عن خطأ أو اقتراح
        </Link>
        <Link href="/admin" className="text-[#5C6660]/75 hover:text-[#173D32]">
          الإدارة
        </Link>
      </div>
    </footer>
  );
}
