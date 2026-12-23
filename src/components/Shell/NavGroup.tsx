"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { openNavGroup, toggleNavCollapsed, useLearned, useNavCollapsed } from "@/lib/progress";
import styles from "./SidebarNav.module.css";

interface Props {
  id: string;
  label: string;
  hrefs: string[];
  slugs: string[];
  icon?: ReactNode;
  children: ReactNode;
}

export default function NavGroup({ id, label, hrefs, slugs, icon, children }: Props) {
  const ref = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();
  const collapsed = useNavCollapsed().includes(id);
  const learned = useLearned();
  const active = hrefs.includes(pathname);
  const done = slugs.filter((slug) => learned.includes(slug)).length;
  const shouldOpen = !collapsed;

  useEffect(() => {
    if (active) openNavGroup(id);
  }, [pathname, active, id]);

  useEffect(() => {
    if (ref.current && ref.current.open !== shouldOpen) ref.current.open = shouldOpen;
  }, [shouldOpen]);

  const chevron = (
    <span className={styles.chevron} aria-hidden="true">
      ›
    </span>
  );

  return (
    <details
      ref={ref}
      className={styles.group}
      open
      data-group={id}
      data-active={active || undefined}
      onToggle={(event) => {
        const { open } = event.currentTarget;
        if (open !== shouldOpen) toggleNavCollapsed(id);
      }}
    >
      <summary className={styles.summary1}>
        {icon}
        <span className={styles.summaryLabel}>{label}</span>
        {slugs.length ? (
          <>
            <span className={styles.visuallyHidden}>
              , {done} of {slugs.length} learned
            </span>
          </>
        ) : null}
        {chevron}
      </summary>
      {children}
    </details>
  );
}
