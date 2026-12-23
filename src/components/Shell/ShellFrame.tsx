"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { openNavGroup, setSidebarCollapsed, useSidebarCollapsed } from "@/lib/progress";
import SkipLink from "./SkipLink";
import ShellHeader from "./ShellHeader";
import RailNav from "./RailNav";
import NavDrawer, { SIDEBAR_TOGGLE_ID } from "./NavDrawer";
import styles from "./ShellFrame.module.css";

const SIDEBAR_ID = "shell-sidebar";

export default function ShellFrame({
  brand,
  controls,
  sidebar,
  children,
}: {
  brand: ReactNode;
  controls: ReactNode;
  sidebar: ReactNode;
  children: ReactNode;
}) {
  const collapsed = useSidebarCollapsed();
  const sidebarRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const synced = useRef(collapsed);
  const pendingGroup = useRef<string | null>(null);

  useEffect(() => {
    if (synced.current === collapsed) return;
    synced.current = collapsed;
    document.documentElement.dataset.sidebar = collapsed ? "collapsed" : "expanded";
    const group = pendingGroup.current;
    pendingGroup.current = null;
    if (group && !collapsed) sidebarRef.current?.querySelector<HTMLElement>(`[data-group="${group}"] > summary`)?.focus();
  }, [collapsed]);

  function setCollapsed(next: boolean) {
    if (next && sidebarRef.current?.contains(document.activeElement)) toggleRef.current?.focus();
    setSidebarCollapsed(next);
  }

  function openGroup(id: string) {
    pendingGroup.current = id;
    openNavGroup(id);
    setSidebarCollapsed(false);
  }

  const leading = (
    <>
      <NavDrawer>{sidebar}</NavDrawer>
      <button
        ref={toggleRef}
        id={SIDEBAR_TOGGLE_ID}
        type="button"
        className={styles.toggle}
        aria-label="Navigation sidebar"
        aria-expanded={!collapsed}
        aria-controls={SIDEBAR_ID}
        onClick={() => setCollapsed(!collapsed)}
      >
        <svg className={styles.icon} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="3" width="12" height="10" rx="1.5" />
          <path d="M6 3v10" />
        </svg>
      </button>
    </>
  );

  return (
    <>
      <SkipLink />
      <ShellHeader leading={leading} brand={brand} controls={controls} />
      <div className={styles.body}>
        <div ref={sidebarRef} id={SIDEBAR_ID} className={styles.sidebar}>
          <div className={styles.full}>{sidebar}</div>
          <div className={styles.rail}>
            <RailNav controlsId={SIDEBAR_ID} onOpenGroup={openGroup} />
          </div>
        </div>
        <main id="main" tabIndex={-1} className={styles.content}>
          {children}
        </main>
      </div>
    </>
  );
}
