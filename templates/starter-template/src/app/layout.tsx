import type { Metadata } from "next";
import type { ReactNode } from "react";

import { siteConfig } from "@/site.config";

import "./globals.css";

export const metadata: Metadata = {
  title: siteConfig.name,
  description: "Built on the Meadowbrook Media shared component library.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
