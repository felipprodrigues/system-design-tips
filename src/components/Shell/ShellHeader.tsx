import type { ReactNode } from "react";
import styles from "./ShellFrame.module.css";

export default function ShellHeader({
  leading,
  brand,
  controls,
}: {
  leading: ReactNode;
  brand: ReactNode;
  controls: ReactNode;
}) {
  return (
    <header className={styles.bar}>
      {leading}
      <span className={styles.brand}>{brand}</span>
      <span className={styles.spacer} />
      <div className={styles.controls}>{controls}</div>
    </header>
  );
}
