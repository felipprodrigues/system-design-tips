import type { MetadataRoute } from "next";
import { groups } from "@/lib/concepts";
import { PRACTICE } from "@/lib/interviewPrep";
import { SITE_URL } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/case-studies`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/walkthrough`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/frontend`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/linkedin-skills`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/interview-qa`, changeFrequency: "monthly", priority: 0.8 },
    ...Object.values(PRACTICE).map((href) => ({
      url: `${SITE_URL}${href}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    { url: `${SITE_URL}/code-review-assessment/leave-desk`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/about`, changeFrequency: "yearly", priority: 0.5 },
    ...groups.flatMap((group) =>
      group.concepts.map((concept) => ({
        url: `${SITE_URL}/concepts/${concept.slug}`,
        changeFrequency: "monthly" as const,
        priority: 0.8,
      })),
    ),
  ];
}
