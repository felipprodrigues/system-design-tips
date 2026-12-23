"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { NavSuffix, useNavStatus } from "./NavStatus";
import styles from "./SidebarNav.module.css";

interface Props {
  href: string;
  label: string;
  slug?: string;
  announcement?: boolean;
  section?: boolean;
  icon?: ReactNode;
}

function ProgressLink(props: Props & { slug: string }) {
  const done = useNavStatus(props.slug) === "done";
  return <Row {...props} progress={done ? "done" : "todo"} />;
}

export default function NavLink(props: Props) {
  return props.slug ? <ProgressLink {...props} slug={props.slug} /> : <Row {...props} />;
}

function Row({ href, label, slug, announcement, section, icon, progress }: Props & { progress?: "done" | "todo" }) {
  const pathname = usePathname();
  const current = !announcement && pathname === href;
  return (
    <Link href={href} className={section ? `${styles.row} ${styles.section}` : styles.row} aria-current={current ? "page" : undefined} data-progress={progress}>
      {icon}
      <span className={styles.label}>{label}</span>
      {slug ? <NavSuffix slug={slug} /> : null}
    </Link>
  );
}
