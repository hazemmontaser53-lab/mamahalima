"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-md py-12 text-center">
      <div className="surface-paper rounded-3xl p-8">
        <h2 className="font-display-ar text-xl font-bold text-[#173D32]">
          حدث خطأ غير متوقع
        </h2>
        <p className="mt-2 text-xs text-[#5C6660]">
          نعتذر عن هذا العطل المؤقت. يمكنك إعادة المحاولة الآن.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 rounded-xl bg-[#173D32] px-5 py-2.5 text-sm font-semibold text-[#F8F6EF]"
        >
          إعادة المحاولة
        </button>
      </div>
    </div>
  );
}
