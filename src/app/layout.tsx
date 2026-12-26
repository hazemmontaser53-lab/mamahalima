import type { Metadata, Viewport } from "next";
import { Amiri, Amiri_Quran, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { BootSplashController } from "@/components/BootSplash";
import { APP_DEDICATION, APP_FULL_TITLE, APP_NAME } from "@/lib/constants";

const ibmPlex = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-ibm-plex",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-amiri-family",
  display: "swap",
});

const amiriQuran = Amiri_Quran({
  subsets: ["arabic"],
  weight: ["400"],
  variable: "--font-amiri-quran",
  display: "swap",
});

const IOS_STARTUP_IMAGES = [
  { url: "/splash/apple-splash-1320x2868.png", media: "(device-width: 440px) and (device-height: 956px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
  { url: "/splash/apple-splash-1206x2622.png", media: "(device-width: 402px) and (device-height: 874px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
  { url: "/splash/apple-splash-1290x2796.png", media: "(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
  { url: "/splash/apple-splash-1179x2556.png", media: "(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
  { url: "/splash/apple-splash-1170x2532.png", media: "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
  { url: "/splash/apple-splash-1284x2778.png", media: "(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
  { url: "/splash/apple-splash-1125x2436.png", media: "(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
  { url: "/splash/apple-splash-1242x2688.png", media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
  { url: "/splash/apple-splash-828x1792.png", media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
  { url: "/splash/apple-splash-750x1334.png", media: "(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
  { url: "/splash/apple-splash-1242x2208.png", media: "(device-width: 414px) and (device-height: 736px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
  { url: "/splash/apple-splash-640x1136.png", media: "(device-width: 320px) and (device-height: 568px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
  { url: "/splash/apple-splash-1536x2048.png", media: "(device-width: 768px) and (device-height: 1024px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
  { url: "/splash/apple-splash-1620x2160.png", media: "(device-width: 810px) and (device-height: 1080px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
  { url: "/splash/apple-splash-1640x2360.png", media: "(device-width: 820px) and (device-height: 1180px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
  { url: "/splash/apple-splash-1668x2388.png", media: "(device-width: 834px) and (device-height: 1194px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
  { url: "/splash/apple-splash-2048x2732.png", media: "(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
];

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: APP_FULL_TITLE,
  description: APP_DEDICATION,
  applicationName: APP_NAME,
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: APP_NAME,
    startupImage: IOS_STARTUP_IMAGES,
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/icon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: APP_FULL_TITLE,
    description: APP_DEDICATION,
    type: "website",
    locale: "ar_EG",
    images: [{ url: "/images/mama-halima-logo.jpg", width: 512, height: 512 }],
  },
};

export const viewport: Viewport = {
  themeColor: "#14352C",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

// Critical inline CSS guarantees the branded splash paints instantly on launch before external CSS/JS loads
const CRITICAL_SPLASH_CSS = `
#mh-boot-splash {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  padding: 24px;
  background-color: #14352C;
  background-image: radial-gradient(circle at 50% 44%, rgba(39, 107, 85, 0.34), rgba(20, 53, 44, 0) 58%);
  color: #F8F6EF;
  text-align: center;
  direction: rtl;
  opacity: 1;
  transition: opacity 0.45s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.45s ease;
}
#mh-boot-splash.mh-splash-hidden {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}
.mh-splash-logo {
  width: min(42vw, 168px);
  height: min(42vw, 168px);
  border-radius: 26px;
  overflow: hidden;
  border: 1.5px solid rgba(197, 166, 106, 0.58);
  box-shadow: 0 20px 50px -20px rgba(0, 0, 0, 0.55);
  background-color: #14352C;
  flex-shrink: 0;
}
.mh-splash-logo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.mh-splash-title {
  margin: 0;
  font-family: "IBM Plex Sans Arabic", "Amiri", system-ui, -apple-system, sans-serif;
  font-size: clamp(18px, 5vw, 22px);
  font-weight: 700;
  line-height: 1.5;
  color: #F8F6EF;
}
.mh-splash-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: rgba(229, 207, 160, 0.9);
  font-family: "IBM Plex Sans Arabic", system-ui, -apple-system, sans-serif;
}
.mh-splash-spinner {
  width: 28px;
  height: 28px;
  border-radius: 9999px;
  border: 2.5px solid rgba(197, 166, 106, 0.24);
  border-top-color: #C5A66A;
  animation: mh-spin 0.85s linear infinite;
}
@keyframes mh-spin {
  to { transform: rotate(360deg); }
}
@media (prefers-reduced-motion: reduce) {
  .mh-splash-spinner {
    animation-duration: 1.8s;
  }
}
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${ibmPlex.variable} ${amiri.variable} ${amiriQuran.variable}`}
    >
      <head>
        <link
          rel="preload"
          as="image"
          href="/images/mama-halima-logo.webp"
          type="image/webp"
        />
        <style dangerouslySetInnerHTML={{ __html: CRITICAL_SPLASH_CSS }} />
      </head>
      <body className="antialiased selection:bg-[#C5A66A]/25 selection:text-[#173D32]">
        {/* Instant Branded Splash Screen (replaces black/blank launch flash) */}
        <div
          id="mh-boot-splash"
          role="status"
          aria-live="polite"
          aria-label="جاري تحميل تطبيق ماما حليمة صدقة جارية"
        >
          <div className="mh-splash-logo">
            <img
              src="/images/mama-halima-logo.webp"
              alt="شعار ماما حليمة"
              width={168}
              height={168}
              decoding="sync"
              fetchPriority="high"
            />
          </div>
          <div>
            <p className="mh-splash-title">صدقة جارية على روح ماما حليمة</p>
            <p className="mh-splash-sub">جاري التحميل...</p>
          </div>
          <div className="mh-splash-spinner" aria-hidden="true" />
        </div>
        {/* Failsafe so splash can never lock the screen if JS fails */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "setTimeout(function(){var e=document.getElementById('mh-boot-splash');if(e&&!e.classList.contains('mh-splash-hidden')){e.classList.add('mh-splash-hidden');setTimeout(function(){e.style.display='none';},480);}},4000);",
          }}
        />
        <BootSplashController />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
