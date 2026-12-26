/**
 * Invokes the protected /api/cron/daily-push endpoint.
 * Suitable for Linux cron, GitHub Actions, Railway cron, or manual execution:
 *   NEXT_PUBLIC_APP_URL=https://your-domain.com CRON_SECRET=xxx npm run push:daily
 */
const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
const secret = process.env.CRON_SECRET;

if (!secret) {
  console.error("CRON_SECRET is required.");
  process.exit(1);
}

const res = await fetch(`${baseUrl}/api/cron/daily-push`, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${secret}`,
    "Content-Type": "application/json",
  },
});

const text = await res.text();
console.log(`HTTP ${res.status}: ${text}`);
if (!res.ok) process.exit(1);
