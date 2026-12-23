import { afterEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderWithStorage, storedList } from "@/test/appTestUtils";
import ShellFrame from "./ShellFrame";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

vi.stubGlobal("matchMedia", () => ({ addEventListener() {}, removeEventListener() {} }));

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.sidebar;
});

function Frame() {
  return (
    <ShellFrame brand={<a href="#home">Brand</a>} controls={<button>Theme</button>} sidebar={
        <>
          <a href="/x">Side link</a>
          <details data-group="group:fundamentals">
            <summary>Fundamentals</summary>
          </details>
        </>
      }>
      <p>Body</p>
    </ShellFrame>
  );
}

function frame() {
  return renderWithStorage(<Frame />);
}

test("DOM order is skip link, header, sidebar region, main", () => {
  const { container } = frame();
  const [skip, header, body] = Array.from(container.children);
  expect(skip.getAttribute("href")).toBe("#main");
  expect(header.tagName).toBe("HEADER");
  expect(body.children[0].id).toBe("shell-sidebar");
  expect(body.children[1].tagName).toBe("MAIN");
  expect(container.querySelectorAll("main")).toHaveLength(1);
  expect(container.querySelector("aside")).toBeNull();
  const main = container.querySelector("main")!;
  expect(main.id).toBe("main");
  main.focus();
  expect(document.activeElement).toBe(main);
});

test("toggle keeps its name while aria-expanded flips and collapse switches to the rail", () => {
  frame();
  const toggle = screen.getByRole("button", { name: "Navigation sidebar" });
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  expect(toggle.getAttribute("aria-controls")).toBe("shell-sidebar");
  fireEvent.click(toggle);
  expect(screen.getByRole("button", { name: "Navigation sidebar" })).toBe(toggle);
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  expect(document.documentElement.dataset.sidebar).toBe("collapsed");
  expect(storedList("sd-nav-collapsed")).toContain("sidebar");
});

test("focus inside the sidebar moves to the toggle when it collapses", () => {
  const { container } = frame();
  const link = container.querySelector<HTMLElement>("#shell-sidebar a")!;
  link.focus();
  fireEvent.click(screen.getByRole("button", { name: "Navigation sidebar" }));
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Navigation sidebar" }));
});

test("a storage change from another tab updates the layout and one click still toggles", () => {
  frame();
  const toggle = screen.getByRole("button", { name: "Navigation sidebar" });
  localStorage.setItem("sd-nav-collapsed", JSON.stringify(["sidebar"]));
  act(() => {
    window.dispatchEvent(new StorageEvent("storage", { key: "sd-nav-collapsed" }));
  });
  expect(document.documentElement.dataset.sidebar).toBe("collapsed");
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(toggle);
  expect(document.documentElement.dataset.sidebar).toBe("expanded");
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
});

test("collapse is remembered across remount", () => {
  frame();
  fireEvent.click(screen.getByRole("button", { name: "Navigation sidebar" }));
  cleanup();
  render(<Frame />);
  act(() => {
    window.dispatchEvent(new StorageEvent("storage", { key: null }));
  });
  expect(screen.getByRole("button", { name: "Navigation sidebar" }).getAttribute("aria-expanded")).toBe("false");
});

test("collapsed state seeded in storage renders the toggle collapsed", () => {
  renderWithStorage(<Frame />, { "sd-nav-collapsed": ["sidebar"] });
  expect(screen.getByRole("button", { name: "Navigation sidebar" }).getAttribute("aria-expanded")).toBe("false");
});

test("rail items have accessible names", () => {
  frame();
  const rail = screen.getByRole("navigation", { name: "Learning path, collapsed", hidden: true });
  const items = [...within(rail).getAllByRole("link", { hidden: true }), ...within(rail).getAllByRole("button", { hidden: true })];
  expect(items.length).toBeGreaterThan(3);
  for (const item of items) expect(item.getAttribute("aria-label")).toBeTruthy();
});

test("rail tooltip appears on keyboard focus and closes with Escape", async () => {
  frame();
  const rail = screen.getByRole("navigation", { name: "Learning path, collapsed", hidden: true });
  const first = within(rail).getAllByRole("link", { hidden: true })[0];
  const label = first.getAttribute("aria-label")!;
  act(() => first.focus());
  expect((await screen.findByRole("tooltip")).textContent).toBe(label);
  fireEvent.keyDown(first, { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
});

test("a group button in the rail expands the sidebar and opens that group", () => {
  renderWithStorage(<Frame />, { "sd-nav-collapsed": ["sidebar", "group:fundamentals"] });
  const rail = screen.getByRole("navigation", { name: "Learning path, collapsed", hidden: true });
  fireEvent.click(within(rail).getByRole("button", { name: "Fundamentals", hidden: true }));
  expect(screen.getByRole("button", { name: "Navigation sidebar" }).getAttribute("aria-expanded")).toBe("true");
  expect(document.documentElement.dataset.sidebar).toBe("expanded");
  expect(storedList("sd-nav-collapsed")).toEqual([]);
  expect(document.activeElement).toBe(
    document.getElementById("shell-sidebar")!.querySelector('[data-group="group:fundamentals"] > summary'),
  );
});
