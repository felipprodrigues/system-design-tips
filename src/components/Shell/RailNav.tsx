"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Tooltip } from "@base-ui/react/tooltip";
import type { ReactElement } from "react";
import { navTree, type NavItem } from "@/lib/navigation";
import { navIcon } from "./navIcons";
import styles from "./RailNav.module.css";

const hrefsOf = (items: NavItem[]): string[] =>
  items.flatMap((item) => [...(item.href && !item.announcement ? [item.href] : []), ...hrefsOf(item.children ?? [])]);

function RailItem({ label, trigger }: { label: string; trigger: ReactElement }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={trigger} />
      <Tooltip.Portal>
        <Tooltip.Positioner side="right" sideOffset={8} className={styles.positioner}>
          <Tooltip.Popup role="tooltip" className={styles.tooltip}>{label}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export default function RailNav({ controlsId, onOpenGroup }: { controlsId: string; onOpenGroup: (id: string) => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Learning path, collapsed" className={styles.rail}>
      <Tooltip.Provider>
        <ul className={styles.list}>
          {navTree
            .filter((group) => group.href || group.items.length > 0)
            .map((group) => {
              const Icon = navIcon(group.id);
              const icon = <Icon className={styles.icon} aria-hidden="true" />;
              return (
                <li key={group.id}>
                  <RailItem
                    label={group.label}
                    trigger={
                      group.href ? (
                        <Link href={group.href} className={styles.item} aria-label={group.label} aria-current={pathname === group.href ? "page" : undefined}>
                          {icon}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          className={styles.item}
                          aria-label={group.label}
                          aria-expanded="false"
                          aria-controls={controlsId}
                          data-active={hrefsOf(group.items).includes(pathname) || undefined}
                          onClick={() => onOpenGroup(group.id)}
                        >
                          {icon}
                        </button>
                      )
                    }
                  />
                </li>
              );
            })}
        </ul>
      </Tooltip.Provider>
    </nav>
  );
}
