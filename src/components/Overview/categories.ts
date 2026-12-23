import { Box, CodeXml, Database, Layers, Route, type LucideIcon } from "lucide-react";
import type { Tone } from "@/design-system/tone";

export interface CategoryMeta {
  label: string;
  blurb: string;
  description: string;
  Icon: LucideIcon;
  tone: Tone;
}

const FALLBACK: CategoryMeta = { label: "", blurb: "", description: "", Icon: Route, tone: "accent" };

const BY_TITLE: Record<string, CategoryMeta> = {
  Fundamentals: {
    label: "Fundamentals",
    blurb: "Core concepts and building blocks.",
    description: "The building blocks of system design, architecture and core concepts.",
    Icon: Box,
    tone: "accent",
  },
  "Scaling and Trade-offs": {
    label: "Scaling",
    blurb: "Design for growing demand.",
    description: "Strategies to handle growth, performance and real-world trade-offs.",
    Icon: Layers,
    tone: "violet",
  },
  "Communication and APIs": {
    label: "APIs",
    blurb: "Connect distributed systems.",
    description: "How systems communicate, exchange data and expose functionality.",
    Icon: CodeXml,
    tone: "teal",
  },
  "Data Storage and Management Strategies": {
    label: "Data storage",
    blurb: "Understand persistence and data modeling.",
    description: "Data models, storage options and consistency at scale.",
    Icon: Database,
    tone: "warm",
  },
  "System Design 101": {
    label: "System Design 101",
    blurb: "End-to-end stories and real examples.",
    description: "Two capstone stories that tie every concept together end to end.",
    Icon: Route,
    tone: "pink",
  },
};

export function categoryMeta(title: string): CategoryMeta {
  return BY_TITLE[title] ?? FALLBACK;
}
