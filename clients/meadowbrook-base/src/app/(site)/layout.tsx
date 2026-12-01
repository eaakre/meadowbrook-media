import { Footer, Navbar } from "@meadowbrook/ui-core";
import type { ReactNode } from "react";

import { siteConfig } from "@/site.config";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Navbar
        logo={siteConfig.name}
        links={[
          { label: "About", href: "/about" },
          { label: "Contact", href: "/contact" },
        ]}
      />
      <main>{children}</main>
      <Footer copyright={`© ${new Date().getFullYear()} ${siteConfig.name}. All rights reserved.`} />
    </>
  );
}
