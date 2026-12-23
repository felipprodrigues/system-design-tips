import Link from "next/link";
import { ArrowRight, Box, Clock, CodeXml, Layers } from "lucide-react";
import { Card } from "@/design-system/primitives/Card/Card";
import { Eyebrow } from "@/design-system/primitives/Eyebrow/Eyebrow";
import { Heading } from "@/design-system/primitives/Heading/Heading";
import { Text } from "@/design-system/primitives/Text/Text";
import { groups } from "@/lib/concepts";
import { pageMinutes, pages } from "@/lib/content";
import { PRACTICE } from "@/lib/interviewPrep";
import { formatMinutes } from "@/lib/minutes";
import { categoryMeta } from "./categories";
import styles from "./Overview.module.css";
import OverviewIllustration from "./OverviewIllustration";
import OverviewStart, { LearningPath, StartActions } from "./OverviewStart";

export const LEDE =
  "Core concepts, patterns and trade-offs to design scalable, reliable and maintainable systems.";

export const INTRO = "Concepts, trade-offs, and real-world examples to help you design reliable, scalable, and maintainable systems, one step at a time.";

const conceptCount = groups.reduce((sum, group) => sum + group.concepts.length, 0);
const readingTime = formatMinutes(
  groups.flatMap((group) => group.concepts).reduce((sum, concept) => sum + concept.minutes, 0) +
    pages.reduce((sum, page) => sum + pageMinutes(page.slug), 0),
);

const stats = [
  { Icon: Box, value: String(conceptCount), label: "Concepts" },
  { Icon: Layers, value: String(pages.length), label: "Guides" },
  { Icon: CodeXml, value: String(Object.keys(PRACTICE).length), label: "Exercises" },
  { Icon: Clock, value: readingTime, label: "Reading time" },
];

export default function Overview() {
  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.heroText}>
          <Eyebrow variant="accent">Your learning workspace</Eyebrow>
          <Heading level="page" className={styles.title}>
            Learn system design <span className={styles.titleLine}>by building a solid foundation.</span>
          </Heading>
          <Text variant="lede">{INTRO}</Text>
          <StartActions />
        </div>
        <OverviewIllustration />
      </header>

      <Card>
        <dl className={styles.stats}>
          {stats.map(({ Icon, value, label }) => (
            <div key={label} className={styles.stat}>
              <Icon size={28} aria-hidden="true" className={styles.statIcon} />
              <dt className={styles.statLabel}>{label}</dt>
              <dd className={styles.statValue}>{value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <div className={styles.row}>
        <OverviewStart />
        <LearningPath />
      </div>

      <section id="topics" aria-labelledby="overview-topics">
        <Heading id="overview-topics">Browse by topic</Heading>
        <div className={styles.library}>
          {groups.map((group) => {
            const { label, blurb, Icon, tone } = categoryMeta(group.title);
            return (
              <Card key={group.title} tone={tone} className={styles.category}>
                <Icon size={18} aria-hidden="true" className={styles.icon} />
                <Heading as="h3" className={styles.cardTitle}>
                  <Link className={styles.stretched} href={`/concepts/${group.concepts[0].slug}`}>
                    {label || group.title}
                  </Link>
                </Heading>
                <Text as="p" variant="xs">
                  {blurb}
                </Text>
                <ArrowRight size={14} aria-hidden="true" className={styles.arrow} />
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
