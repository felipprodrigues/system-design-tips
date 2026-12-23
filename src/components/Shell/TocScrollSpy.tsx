"use client";

import { useEffect } from "react";

export default function TocScrollSpy({ ids }: { ids: readonly string[] }) {
  useEffect(() => {
    const links = document.querySelectorAll<HTMLAnchorElement>("[data-toc] a[href^='#']");
    const setCurrent = (id: string) => {
      links.forEach((link) => {
        if (link.getAttribute("href") === `#${id}`) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    };

    const closeDisclosure = (event: Event) => {
      const link = (event.target as Element).closest("a");
      link?.closest("details")?.removeAttribute("open");
    };
    document.querySelectorAll("[data-toc] details").forEach((d) => d.addEventListener("click", closeDisclosure));

    const chrome = getComputedStyle(document.documentElement).getPropertyValue("--sd-chrome-h").trim();
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        const first = ids.find((id) => visible.has(id));
        if (first) setCurrent(first);
      },
      { rootMargin: `-${chrome} 0px -60% 0px` },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => {
      observer.disconnect();
      document.querySelectorAll("[data-toc] details").forEach((d) => d.removeEventListener("click", closeDisclosure));
    };
  }, [ids]);

  return null;
}
