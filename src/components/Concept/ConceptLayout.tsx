import Toc from "../Shell/Toc";
import type { ConceptHeading } from "@/concepts/headings";
import styles from "./Concept.module.css";

interface ConceptLayoutProps {
  children: React.ReactNode;
  rail: React.ReactNode;
  toc?: readonly Pick<ConceptHeading, "id" | "title">[];
}

export default function ConceptLayout({ children, rail, toc }: ConceptLayoutProps) {
  const hasToc = toc !== undefined && toc.length > 0;
  return (
    <div className={styles.layout}>
      <div className={styles.content}>
        {hasToc && <Toc items={toc} part="narrow" />}
        {children}
      </div>
      <div className={styles.aside}>
        {hasToc && <Toc items={toc} part="wide" />}
        {rail}
      </div>
    </div>
  );
}
