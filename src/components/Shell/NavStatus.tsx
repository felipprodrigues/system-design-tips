"use client";

import { ProgressBar } from "@/design-system";
import { useRoadmap } from "@/lib/roadmap";
import { statusOf, useLearned, useVisited, type Status } from "@/lib/progress";
import styles from "./SidebarNav.module.css";

const SUFFIX: Record<Status, string> = {
  done: ", learned",
  doing: ", in progress",
  todo: ", not started",
};

export function useNavStatus(slug: string): Status {
  return statusOf(slug, useLearned(), useVisited());
}

export function NavSuffix({ slug }: { slug: string }) {
  return <span className={styles.visuallyHidden}>{SUFFIX[useNavStatus(slug)]}</span>;
}

export function NavProgress() {
  const { percent } = useRoadmap();
  return (
    <div className={styles.progress}>
      <div className={styles.progressHead}>
        <span>Your progress</span>
        <span className={styles.meta}>{Math.round(percent)}%</span>
      </div>
      <ProgressBar value={percent} tone="accent" label="Your progress" />
    </div>
  );
}
