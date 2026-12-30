export async function register() {
  // Run the lightweight daily Web Push scheduler only on the persistent Node.js server runtime
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (process.env.DISABLE_INTERNAL_PUSH_SCHEDULER === "1") return;
  if (process.env.VERCEL === "1") return; // Vercel uses vercel.json cron instead

  const g = globalThis as typeof globalThis & { __mhPushSchedulerStarted?: boolean };
  if (g.__mhPushSchedulerStarted) return;
  g.__mhPushSchedulerStarted = true;

  const { isVapidConfigured } = await import("./lib/push");
  if (!isVapidConfigured()) {
    return;
  }

  const { dispatchDailyPushNotifications } = await import("./lib/push-dispatcher");
  const INTERVAL_MS = 10 * 60 * 1000; // Every 10 minutes; strict last_sent_date ensures 1 push/day

  const runTick = async () => {
    try {
      const summary = await dispatchDailyPushNotifications({ forceWindow: false });
      if (summary.sentCount > 0 || summary.failedCount > 0 || summary.expiredCount > 0) {
        console.log(
          `[daily-push] sent=${summary.sentCount} expired=${summary.expiredCount} failed=${summary.failedCount}`
        );
      }
    } catch (err) {
      console.error("[daily-push] scheduler tick error:", err);
    }
  };

  // Run once shortly after startup, then every 10 minutes
  const initialTimer = setTimeout(runTick, 25_000);
  if (typeof initialTimer.unref === "function") initialTimer.unref();

  const timer = setInterval(runTick, INTERVAL_MS);
  if (typeof timer.unref === "function") timer.unref();
}
