import "./tokens.css";
import "./base.css";
import "./stage.css";

// Where the site lives, so shared links carry a full address for the preview
// image. Set SITE_URL when deploying; on Vercel the production domain is used.
const SITE_URL =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://zxlcrg.github.io");

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Leon Chandra Razib, software engineer and team lead",
  description:
    "Leon Chandra Razib builds software and leads the people who build it. Nine years, seven live platforms, a team of 5 to 8, in Dhaka.",
  openGraph: {
    title: "Leon Chandra Razib, software engineer and team lead",
    description: "Nine years, seven live platforms, a team of 5 to 8.",
    type: "website",
  },
};

export const viewport = {
  themeColor: "#0a0d16",
};

// The site's root layout. The page is one stage of lights (Stage.js) with
// eleven short scenes of words (page.js).
export default function StageRootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="" />
        {/* One request per family: asked for together, Fontshare has returned
            a different second face than the one named. */}
        <link
          href="https://api.fontshare.com/v2/css?f[]=clash-display@600,700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
