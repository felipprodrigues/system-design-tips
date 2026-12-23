import Link from "next/link";
import { studiesForConcept } from "@/lib/caseStudies";
import LinkRow from "../Shell/LinkRow";
import { bySlug } from "@/lib/concepts";
import type { ConceptSlugProps } from "./types";
import styles from "./Concept.module.css";

/* Related concepts are authored per entry; related case studies come from the
   link caseStudies.ts already carries. Only half the concepts have a study, so
   that block is dropped entirely rather than rendered empty. */
export default function ConceptRail({ slug }: ConceptSlugProps) {
  const entry = bySlug.get(slug);
  if (!entry) throw new Error(`Unknown concept slug: ${slug}`);

  const related = entry.concept.related
    .map((s) => bySlug.get(s))
    .filter((r) => r !== undefined);
  const studies = studiesForConcept(slug);

  return (
    <aside className={styles.rail} aria-label="Related reading">
      {related.length > 0 && (
        <section className={styles.railSection}>
          <h2 className={styles.railTitle}>Related concepts</h2>
          <ul className={styles.railList}>
            {related.map(({ concept, group }) => (
              <li key={concept.slug}>
                <LinkRow
                  href={`/concepts/${concept.slug}`}
                  title={concept.title}
                  meta={`${group.title} · ${concept.minutes} min`}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {studies.length > 0 && (
        <section className={styles.railSection}>
          <h2 className={styles.railTitle}>Related case studies</h2>
          <ul className={styles.railList}>
            {studies.map((study) => (
              <li key={study.url}>
                <LinkRow
                  href={study.url}
                  title={study.title}
                  meta={`${study.company}${study.kind ? ` · ${study.kind}` : ""}`}
                  external
                />
              </li>
            ))}
          </ul>
          <Link href="/case-studies" className={styles.railMore}>
            All case studies
          </Link>
        </section>
      )}
    </aside>
  );
}
