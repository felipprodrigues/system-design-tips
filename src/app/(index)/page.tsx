import type { Metadata } from "next";
import Overview, { LEDE } from "@/components/Overview/Overview";
import { SITE_NAME } from "@/lib/seo";

const title = "System Design Bits: learn frontend system design by doing";

export const metadata: Metadata = {
  title: { absolute: title },
  description: LEDE,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    title,
    description: LEDE,
  },
};

export default function Home() {
  return <Overview />;
}
