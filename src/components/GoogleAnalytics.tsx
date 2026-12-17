import Script from "next/script";

/**
 * Google Analytics 4. Loads nothing without a measurement ID, so development servers and tests
 * send no visits. Production builds get the ID from .env.production.
 *
 * Page changes inside the app are counted by GA4 itself ("page changes based on browser history
 * events", on by default in the stream's enhanced measurement), as with the old app's tag.
 */
export default function GoogleAnalytics({ measurementId }: { measurementId?: string }) {
  if (!measurementId) return null;
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', ${JSON.stringify(measurementId)});`}
      </Script>
    </>
  );
}
