"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import styles from "./ShellFrame.module.css";
import drawerStyles from "./NavDrawer.module.css";

export const SIDEBAR_TOGGLE_ID = "shell-sidebar-toggle";
export const WIDE_QUERY = "(min-width: 960px)";

type Closable = { open: boolean; close: () => void };

function isVisible(el: HTMLElement | null) {
  return !!el && el.getClientRects().length > 0;
}

export function closeDrawer(dialog: Closable, opener: HTMLElement | null, fallbackId: string) {
  if (dialog.open) dialog.close();
  const target = isVisible(opener) ? opener : document.getElementById(fallbackId);
  target?.focus();
}

export default function NavDrawer({ children }: { children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const lastPath = useRef(pathname);

  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    const dialog = dialogRef.current;
    if (dialog?.open) closeDrawer(dialog, openerRef.current, "main");
  }, [pathname]);

  useEffect(() => {
    const mq = window.matchMedia(WIDE_QUERY);
    function onChange(e: MediaQueryListEvent) {
      const dialog = dialogRef.current;
      if (e.matches && dialog?.open) closeDrawer(dialog, openerRef.current, SIDEBAR_TOGGLE_ID);
    }
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  function close() {
    if (dialogRef.current) closeDrawer(dialogRef.current, openerRef.current, "main");
  }

  return (
    <>
      <button
        ref={openerRef}
        type="button"
        className={styles.trigger}
        aria-label="Open navigation"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
      >
        <svg className={styles.icon} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d="M2 4h12M2 8h12M2 12h12" />
        </svg>
      </button>
      <dialog
        ref={dialogRef}
        className={drawerStyles.drawer}
        aria-label="Navigation"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className={drawerStyles.head}>
          {/* eslint-disable-next-line jsx-a11y/no-autofocus -- contract: close button takes initial focus */}
          <button type="button" className={styles.trigger} aria-label="Close navigation" autoFocus onClick={close}>
            <svg className={styles.icon} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              <path d="M3 3l10 10M13 3L3 13" />
            </svg>
          </button>
        </div>
        {children}
      </dialog>
    </>
  );
}
