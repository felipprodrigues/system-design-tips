import Link from "next/link";
import styles from "./LinkRow.module.css";

interface LinkRowProps {
  href: string;
  title: string;
  meta?: string;
  external?: boolean;
}

export default function LinkRow({ href, title, meta, external }: LinkRowProps) {
  const content = (
    <>
      <span className={styles.title}>{title}</span>
      {meta ? <span className={styles.meta}>{meta}</span> : null}
    </>
  );
  if (external) {
    return (
      <a className={styles.row} href={href} target="_blank" rel="noreferrer">
        {content}
      </a>
    );
  }
  return (
    <Link className={styles.row} href={href}>
      {content}
    </Link>
  );
}
