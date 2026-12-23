"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Check, Play } from "lucide-react";
import { buttonStyles } from "@/design-system/primitives/Button/Button";
import { Card } from "@/design-system/primitives/Card/Card";
import { Eyebrow } from "@/design-system/primitives/Eyebrow/Eyebrow";
import { Heading } from "@/design-system/primitives/Heading/Heading";
import { NumberBadge } from "@/design-system/primitives/NumberBadge/NumberBadge";
import { ProgressBar } from "@/design-system/primitives/ProgressBar/ProgressBar";
import { Text } from "@/design-system/primitives/Text/Text";
import { groups, reading } from "@/lib/concepts";
import { useRoadmap } from "@/lib/roadmap";
import { categoryMeta } from "./categories";
import styles from "./Overview.module.css";

const placement = new Map(
  groups.flatMap((group) =>
    group.concepts.map((concept, index) => [
      concept.slug,
      `${categoryMeta(group.title).label || group.title} · Chapter ${String(index + 1).padStart(2, "0")}`,
    ]),
  ),
);

function useStart() {
  const roadmap = useRoadmap();
  const started = roadmap.done > 0 || !!roadmap.lastVisited;
  const concept = roadmap.next?.concept ?? (started ? undefined : reading[0].concept);
  const section = roadmap.sections.find((s) => s.concepts.some((c) => c.concept.slug === concept?.slug));
  const href = concept ? `/concepts/${concept.slug}` : "/frontend";
  return { roadmap, started, concept, section, href };
}

export function StartActions() {
  const { started, concept, href } = useStart();
  const label = !started ? "Start learning" : concept ? "Continue learning" : "Open Frontend System Design";

  return (
    <div className={styles.actions}>
      <Link href={href} {...buttonStyles({ variant: "primary", className: styles.heroAction })}>
        <Play size={16} aria-hidden="true" />
        {label}
      </Link>
      <Link href="#topics" {...buttonStyles({ variant: "secondary", className: styles.heroAction })}>
        <BookOpen size={16} aria-hidden="true" />
        Explore topics
      </Link>
    </div>
  );
}

export default function OverviewStart() {
  const { started, concept, section, href } = useStart();

  const eyebrow = !started ? "Start learning" : concept ? "Continue learning" : "All concepts read";
  const title = concept?.title ?? "Frontend System Design";
  const meta = concept ? placement.get(concept.slug) : "Nine stages, one stack";
  const action = !started ? "Start learning" : concept ? "Resume" : "Open";

  return (
    <Card className={styles.start} aria-labelledby="overview-start" role="region">
      <Eyebrow variant="accent">{eyebrow}</Eyebrow>
      <Heading id="overview-start" className={styles.startTitle}>
        {title}
      </Heading>
      <Text as="p" variant="xs">
        {meta}
      </Text>
      <div className={styles.startRow}>
        <Link href={href} {...buttonStyles({ variant: "tinted" })}>
          {action}
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
        {concept && (
          <Text as="span" variant="xs">
            ~{concept.minutes} min left
          </Text>
        )}
      </div>
      {concept && section && (
        <div className={styles.progress}>
          <ProgressBar
            value={section.percent}
            label={`${categoryMeta(section.title).label || section.title}: ${section.done} of ${section.total} done`}
          />
          <span className={styles.percent}>{section.percent}%</span>
        </div>
      )}
    </Card>
  );
}

export function LearningPath() {
  const { roadmap } = useStart();
  const nextTitle = roadmap.next
    ? roadmap.sections.find((s) => s.concepts.includes(roadmap.next!))?.title
    : undefined;

  return (
    <Card className={styles.path} aria-labelledby="overview-path" role="region">
      <Heading id="overview-path" as="h2" className={styles.startTitle}>
        Your learning path
      </Heading>
      <Text as="p" variant="xs">
        A suggested order to build consistent knowledge.
      </Text>
      <ol className={styles.steps}>
        {roadmap.sections.map((section, index) => {
          const done = section.percent === 100;
          const next = section.title === nextTitle;
          const { label } = categoryMeta(section.title);
          return (
            <li key={section.title} className={styles.step} data-state={done ? "done" : next ? "next" : undefined}>
              <NumberBadge size="lg" tone={done ? "done" : undefined}>
                {done ? <Check size={14} aria-hidden="true" /> : index + 1}
              </NumberBadge>
              <span className={styles.stepLabel}>{label || section.title}</span>
              <span className={styles.stepState}>{done ? "Done" : next ? "Next" : ""}</span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
