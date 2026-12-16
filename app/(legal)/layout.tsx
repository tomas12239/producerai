

import "@/app/globals.css";

import { MdOutlineHome } from "react-icons/md";
import { Metadata } from "next";
import React from "react";
import Script from "next/script";

const baseUrl = (
  process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art"
).replace(/\/+$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    template: "%s | Producer AI",
    default: "Legal & Policies | Producer AI",
  },
  description:
    "Official legal policies, privacy disclosures, refund terms, and service guidelines for Producer AI.",
  robots: {
    index: true,
    follow: true,
  },
};

export default function LegalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        {/* Plausible Analytics */}
        <Script
          src="https://stats.upscayl.app/js/script.file-downloads.outbound-links.pageview-props.revenue.tagged-events.js"
          strategy="afterInteractive"
          defer
          data-domain="producerai.art"
        />
        <Script id="plausible-init" strategy="afterInteractive">
          {`window.plausible = window.plausible || function() { (window.plausible.q = window.plausible.q || []).push(arguments) }`}
        </Script>
      </head>
      <body>
        <div>
          <a
            className="text-base-content cursor-pointer hover:opacity-80 transition-opacity"
            href="/"
            aria-label="Back to Producer AI home"
          >
            <MdOutlineHome className="text-2xl mx-8 my-8" />
          </a>
          <div className="text-md max-w-3xl mx-auto leading-loose pt-4 pb-8 px-8 prose prose-slate dark:prose-invert prose-headings:font-semibold prose-a:text-primary hover:prose-a:text-primary/80 prose-strong:text-base-content prose-code:text-base-content prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md">
            {children}
          </div>
        </div>
      </body>
    </html>
  );
}
