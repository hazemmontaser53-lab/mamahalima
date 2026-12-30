"use client";

import { Download, PlusSquare, Share, Smartphone, X } from "lucide-react";

export function InstallPromptModal({
  open,
  onClose,
  isIos,
  canInstallPrompt,
  onNativeInstall,
}: {
  open: boolean;
  onClose: () => void;
  isIos: boolean;
  canInstallPrompt: boolean;
  onNativeInstall: () => Promise<unknown>;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#173D32]/50 p-3 backdrop-blur-[2px] sm:items-center"
      onClick={onClose}
    >
      <div
        className="surface-paper w-full max-w-md animate-soft-enter rounded-3xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-dialog-title"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/images/mama-halima-logo.webp"
              alt="حليمة القرآن"
              className="h-12 w-12 rounded-2xl border border-[#C5A66A]/65 object-cover"
            />
            <div>
              <h2 id="install-dialog-title" className="text-base font-semibold text-[#173D32]">
                إضافة التطبيق إلى الشاشة الرئيسية
              </h2>
              <p className="text-xs text-[#5C6660]">خلي حليمة القرآن دايمًا قريب منك</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#5C6660] hover:bg-[#EAE3D5]"
            aria-label="إغلاق"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#242A27]">
          ضيف التطبيق على شاشة موبايلك ليفتح بسرعة كتطبيق كامل مع أيقونة حليمة القرآن وإمكانية
          الوصول إلى القرآن الكريم والدعاء بلمسة واحدة.
        </p>

        {isIos ? (
          <div className="mt-4 space-y-2.5 rounded-2xl bg-[#F2ECE0] p-4">
            <p className="text-xs font-semibold text-[#173D32]">خطوات التثبيت على iPhone / iPad (Safari):</p>
            <div className="flex items-center gap-3 rounded-xl bg-[#FDFCF8] p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#173D32] text-xs font-semibold text-[#F8F6EF]">
                ١
              </span>
              <div className="flex flex-1 items-center justify-between gap-2 text-xs text-[#242A27]">
                <span>اضغط على زر المشاركة في Safari</span>
                <Share className="h-4 w-4 shrink-0 text-[#276B55]" />
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-[#FDFCF8] p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#173D32] text-xs font-semibold text-[#F8F6EF]">
                ٢
              </span>
              <div className="flex flex-1 items-center justify-between gap-2 text-xs text-[#242A27]">
                <span>اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen)</span>
                <PlusSquare className="h-4 w-4 shrink-0 text-[#276B55]" />
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-[#FDFCF8] p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#173D32] text-xs font-semibold text-[#F8F6EF]">
                ٣
              </span>
              <div className="flex flex-1 items-center justify-between gap-2 text-xs text-[#242A27]">
                <span>اضغط «إضافة» (Add) في أعلى الشاشة</span>
                <Smartphone className="h-4 w-4 shrink-0 text-[#276B55]" />
              </div>
            </div>
          </div>
        ) : canInstallPrompt ? (
          <button
            type="button"
            onClick={async () => {
              await onNativeInstall();
              onClose();
            }}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#173D32] py-3 text-sm font-semibold text-[#F8F6EF] transition hover:bg-[#276B55]"
          >
            <Download className="h-4 w-4 text-[#C5A66A]" />
            <span>أضف التطبيق إلى الشاشة الرئيسية</span>
          </button>
        ) : (
          <div className="mt-4 rounded-2xl bg-[#F2ECE0] p-4 text-xs leading-relaxed text-[#242A27]">
            <p className="font-semibold text-[#173D32]">طريقة التثبيت من المتصفح:</p>
            <p className="mt-1.5 text-[#5C6660]">
              افتح قائمة المتصفح (النقاط الثلاث ⋮ في Chrome أو Edge على Android/الكمبيوتر)، ثم اختر
              «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». لا يمكن للمتصفحات إضافة التطبيق تلقائيًا
              دون تأكيد منك.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full rounded-xl border border-[#DDD4C1] py-2.5 text-xs font-medium text-[#5C6660] hover:bg-[#EAE3D5]/70"
        >
          حسنًا
        </button>
      </div>
    </div>
  );
}
