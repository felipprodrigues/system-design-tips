import { ExternalLink } from "lucide-react";
import { createElement } from "react";
import type { NavGroup as Group, NavItem, NavSection } from "@/lib/navigation";
import { navTree, SUPPORT_URL } from "@/lib/navigation";
import NavGroup from "./NavGroup";
import { navIcon } from "./navIcons";
import NavLink from "./NavLink";
import { NavProgress } from "./NavStatus";
import styles from "./SidebarNav.module.css";

const descendants = (items: NavItem[]): NavItem[] =>
  items.flatMap((item) => [item, ...descendants(item.children ?? [])]);

const SECTIONS: { id: NavSection; label?: string }[] = [
  { id: "general" },
  { id: "learn", label: "Learn" },
  { id: "practice", label: "Practice" },
];

function List({ items }: { items: NavItem[] }) {
  const progress = items.some((item) => item.slug);
  return (
    <ul className={`${styles.list} ${progress ? styles.progressList : styles.nested}`}>
      {items.map((item) => (
        <li key={item.id}>
          <NavLink
            href={item.href!}
            label={item.label}
            slug={item.slug}
            announcement={item.announcement}
          />
        </li>
      ))}
    </ul>
  );
}

function Entry({ group }: { group: Group }) {
  const icon = createElement(navIcon(group.id), { className: styles.icon, "aria-hidden": true });
  if (group.href) {
    return (
      <>
        <NavLink href={group.href} label={group.label} section icon={icon} />
        {group.items.length ? <List items={group.items} /> : null}
      </>
    );
  }
  const all = descendants(group.items);
  return (
    <NavGroup
      id={group.id}
      label={group.label}
      hrefs={all.flatMap((i) => (i.href && !i.announcement ? [i.href] : []))}
      slugs={all.flatMap((i) => (i.slug ? [i.slug] : []))}
      icon={icon}
    >
      <List items={group.items} />
    </NavGroup>
  );
}

export default function SidebarNav() {
  return (
    <nav aria-label="Learning path" className={styles.nav}>
      {SECTIONS.map(({ id, label }) => (
        <div key={id} className={styles.block}>
          {label ? <h2 className={styles.heading}>{label}</h2> : null}
          <ul className={styles.list}>
            {navTree
              .filter((group) => group.section === id)
              .map((group) => (
                <li key={group.id}>
                  <Entry group={group} />
                </li>
              ))}
          </ul>
        </div>
      ))}
      <div className={styles.footer}>
        <NavProgress />
        <ul className={styles.list}>
          {navTree
            .filter((group) => group.section === "footer")
            .map((group) => (
              <li key={group.id}>
                <Entry group={group} />
              </li>
            ))}
          <li>
            <a className={`${styles.row} ${styles.section}`} href={SUPPORT_URL} target="_blank" rel="noopener noreferrer">
              <span className={styles.label}>Support the project</span>
              <ExternalLink className={styles.icon} aria-hidden="true" />
            </a>
          </li>
        </ul>
      </div>
    </nav>
  );
}
