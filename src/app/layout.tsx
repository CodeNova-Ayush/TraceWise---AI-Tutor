import type { Metadata } from "next";
import { FeatureGuideBot } from "@/components/FeatureGuideBot";
import "./globals.css";
import "./fieldbook.css";

export const metadata: Metadata = {
  title: "TraceWise — Learn to think. Not just answer.",
  description:
    "Practice Binary Search, inspect your own reasoning, and revisit the evidence in a private, local demo.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"

      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=localStorage.getItem("tracewise-theme");var m=document.querySelector('meta[name="color-scheme"]');if(!m){m=document.createElement("meta");m.name="color-scheme";document.head.appendChild(m);}m.content=(s==="light"||s==="dark")?s:"light";}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen antialiased">
        <a href="#main-workspace" className="skip-link">
          Skip to main content
        </a>
        {children}
        <FeatureGuideBot />
      </body>
    </html>
  );
}
