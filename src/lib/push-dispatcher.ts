import { dayIndexFromDate, getCurrentHourMinute } from "./constants";
import { getRepo } from "./db";
import { isVapidConfigured, sendWebPush } from "./push";

export interface DispatchSummary {
  vapidConfigured: boolean;
  totalActiveSubscriptions: number;
  eligibleCount: number;
  sentCount: number;
  expiredCount: number;
  failedCount: number;
  skippedCount: number;
}

let isDispatching = false;

export async function dispatchDailyPushNotifications(opts?: {
  forceWindow?: boolean;
  onlyActorKey?: string;
}): Promise<DispatchSummary> {
  if (!opts?.forceWindow && !opts?.onlyActorKey && isDispatching) {
    return {
      vapidConfigured: isVapidConfigured(),
      totalActiveSubscriptions: 0,
      eligibleCount: 0,
      sentCount: 0,
      expiredCount: 0,
      failedCount: 0,
      skippedCount: 0,
    };
  }

  const shouldLock = !opts?.forceWindow && !opts?.onlyActorKey;
  if (shouldLock) isDispatching = true;

  try {
    return await dispatchInternal(opts);
  } finally {
    if (shouldLock) isDispatching = false;
  }
}

async function dispatchInternal(opts?: {
  forceWindow?: boolean;
  onlyActorKey?: string;
}): Promise<DispatchSummary> {
  const repo = await getRepo();
  const vapidConfigured = isVapidConfigured();
  const subscriptions = await repo.getActivePushSubscriptions(opts?.onlyActorKey);
  const templates = await repo.listNotificationTemplates(false);

  if (!vapidConfigured || templates.length === 0) {
    return {
      vapidConfigured,
      totalActiveSubscriptions: subscriptions.length,
      eligibleCount: 0,
      sentCount: 0,
      expiredCount: 0,
      failedCount: 0,
      skippedCount: subscriptions.length,
    };
  }

  let eligibleCount = 0;
  let sentCount = 0;
  let expiredCount = 0;
  let failedCount = 0;
  let skippedCount = 0;

  for (const sub of subscriptions) {
    const { hour, date } = getCurrentHourMinute(sub.timezone);
    const targetHour = sub.preferred_time.slice(0, 2);

    // Guarantee strictly ONE daily notification per subscription unless explicitly testing own device
    if (!opts?.forceWindow && (sub.last_sent_date === date || hour !== targetHour)) {
      skippedCount += 1;
      continue;
    }

    eligibleCount += 1;
    const tpl = templates[dayIndexFromDate(date) % templates.length];

    const result = await sendWebPush(
      { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
      {
        title: tpl.title_ar,
        body: tpl.body_ar,
        url: tpl.target_url || "/",
        tag: `mama-halima-${date}`,
      }
    );

    if (result.status === "sent") {
      sentCount += 1;
      if (!opts?.forceWindow) {
        await repo.markPushSent(sub.id, date);
      }
      await repo.logNotification({
        subscriptionId: sub.id,
        title: tpl.title_ar,
        body: tpl.body_ar,
        status: "sent",
      });
    } else if (result.status === "expired") {
      expiredCount += 1;
      await repo.disablePushSubscription(sub.endpoint);
      await repo.logNotification({
        subscriptionId: sub.id,
        title: tpl.title_ar,
        body: tpl.body_ar,
        status: "expired",
        error: result.error,
      });
    } else {
      failedCount += 1;
      await repo.logNotification({
        subscriptionId: sub.id,
        title: tpl.title_ar,
        body: tpl.body_ar,
        status: "failed",
        error: result.error,
      });
    }
  }

  return {
    vapidConfigured,
    totalActiveSubscriptions: subscriptions.length,
    eligibleCount,
    sentCount,
    expiredCount,
    failedCount,
    skippedCount,
  };
}
