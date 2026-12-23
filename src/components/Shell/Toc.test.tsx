import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import LinkRow from "./LinkRow";
import Toc from "./Toc";

const items = [
  { id: "one", title: "One" },
  { id: "two", title: "Two" },
];

let trigger: (entries: Partial<IntersectionObserverEntry>[]) => void;

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(cb: (e: Partial<IntersectionObserverEntry>[]) => void) {
        trigger = cb;
      }
      observe() {}
      disconnect() {}
    },
  );
  for (const { id } of items) {
    const el = document.createElement("h2");
    el.id = id;
    document.body.append(el);
  }
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

test("renders both variants with distinct names and plain anchors", () => {
  const { container } = render(<Toc items={items} />);
  expect(screen.getByRole("navigation", { name: "On this page" })).toBeTruthy();
  expect(screen.getByRole("navigation", { name: "On this page, collapsed" })).toBeTruthy();
  expect(container.querySelectorAll("[id]")).toHaveLength(0);
  expect(container.querySelector("h1,h2,h3,h4,h5,h6")).toBeNull();
  for (const { id } of items) {
    const links = container.querySelectorAll(`a[href="#${id}"]`);
    expect(links).toHaveLength(2);
  }
});

test("scroll-spy marks one link per list", () => {
  const { container } = render(<Toc items={items} />);
  trigger([{ isIntersecting: true, target: document.getElementById("two")! }]);
  const current = container.querySelectorAll("[aria-current]");
  expect(current).toHaveLength(2);
  current.forEach((a) => expect(a.getAttribute("href")).toBe("#two"));
});

test("details closes after a link is activated", () => {
  const { container } = render(<Toc items={items} />);
  const details = container.querySelector("details")!;
  details.open = true;
  fireEvent.click(details.querySelector("a")!);
  expect(details.open).toBe(false);
});

test("LinkRow meta is optional", () => {
  const { rerender } = render(<LinkRow href="/a" title="A" meta="3 min" />);
  expect(screen.getByText("3 min")).toBeTruthy();
  rerender(<LinkRow href="/a" title="A" />);
  expect(screen.queryByText("3 min")).toBeNull();
});
