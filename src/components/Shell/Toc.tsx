import type { ConceptHeading } from "@/concepts/headings";
import TocScrollSpy from "./TocScrollSpy";
import styles from "./Toc.module.css";

type Item = Pick<ConceptHeading, "id" | "title">;

function List({ items }: { items: readonly Item[] }) {
  return (
    <ul className={styles.list}>
      {items.map((item) => (
        <li key={item.id}>
          <a className={styles.link} href={`#${item.id}`}>
            {item.title}
          </a>
        </li>
      ))}
    </ul>
  );
}

export default function Toc({ items, part }: { items: readonly Item[]; part?: "wide" | "narrow" }) {
  return (
    <div data-toc="">
      {part !== "narrow" && (
      <nav aria-label="On this page" className={styles.wide}>
        <p className={styles.title}>On this page</p>
        <List items={items} />
      </nav>
      )}
      {part !== "wide" && (
      <nav aria-label="On this page, collapsed" className={styles.narrow}>
        <details>
          <summary className={styles.summary}>On this page</summary>
          <List items={items} />
        </details>
      </nav>
      )}
      {part !== "narrow" && <TocScrollSpy ids={items.map((item) => item.id)} />}
    </div>
  );
}
