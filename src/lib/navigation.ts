import { groups } from "./concepts";
import { pages } from "./content";
import { PRACTICE, PRACTICE_TITLES } from "./interviewPrep";
import { releases } from "./releases";

export interface NavItem {
  id: string;
  label: string;
  href?: string;
  slug?: string;
  children?: NavItem[];
  announcement?: true;
}

export type NavSection = "general" | "learn" | "practice" | "footer";

export interface NavGroup {
  id: string;
  label: string;
  section: NavSection;
  href?: string;
  items: NavItem[];
}

export const kebab = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const SUPPORT_URL = "https://buymeacoffee.com/devrodrigus";

const PAGE_LABELS: Record<string, string> = {
  walkthrough: "The Method",
};

const GROUP_LABELS: Record<string, string> = {
  "Data Storage and Management Strategies": "Data storage and management",
};

const pageHref = (slug: string) => {
  const page = pages.find((p) => p.slug === slug);
  if (!page) throw new Error(`Unknown content page: ${slug}`);
  return page.href;
};

export const navTree: NavGroup[] = [
  { id: "overview", label: "Overview", section: "general", href: "/", items: [] },
  { id: "method", label: PAGE_LABELS.walkthrough, section: "general", href: pageHref("walkthrough"), items: [] },
  { id: "case-studies", label: "Case studies", section: "general", href: "/case-studies", items: [] },
  { id: "about", label: "About", section: "general", href: "/about", items: [] },
  { id: "frontend-system-design", label: "Frontend System Design", section: "learn", href: "/frontend", items: [] },
  ...groups.map((group) => ({
    id: `group:${kebab(group.title)}`,
    label: GROUP_LABELS[group.title] ?? group.title,
    section: "learn" as const,
    items: group.concepts.map((concept) => ({
      id: `concept:${concept.slug}`,
      label: concept.title,
      href: `/concepts/${concept.slug}`,
      slug: concept.slug,
    })),
  })),
  {
    id: "exercises",
    label: "Exercises",
    section: "practice",
    items: Object.entries(PRACTICE).map(([id, href]) => ({
      id: `practice:${id}`,
      label: PRACTICE_TITLES[id],
      href,
    })),
  },
  {
    id: "code-reviews",
    label: "Code reviews",
    section: "practice",
    href: "/code-review-assessment/leave-desk",
    items: [],
  },
  { id: "interview-qa", label: "Interview Q&A", section: "practice", href: "/interview-qa", items: [] },
  {
    id: "whats-new",
    label: "What's new",
    section: "footer",
    items: [...releases].reverse().map((release) => ({
      id: `release:${release.href}`,
      label: release.title,
      href: release.href,
      announcement: true,
    })),
  },
];
