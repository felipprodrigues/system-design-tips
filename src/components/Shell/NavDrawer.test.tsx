import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { usePathname } from "next/navigation";
import NavDrawer, { closeDrawer } from "./NavDrawer";

vi.mock("next/navigation", () => ({ usePathname: vi.fn(() => "/") }));

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
});

function setup(visible: boolean) {
  const opener = document.createElement("button");
  const fallback = document.createElement("button");
  fallback.id = "fb";
  document.body.append(opener, fallback);
  opener.getClientRects = () => (visible ? ([1] as unknown as DOMRectList) : ([] as unknown as DOMRectList));
  return { opener, fallback };
}

test("close returns focus to a visible opener", () => {
  const { opener } = setup(true);
  const dialog = { open: true, close: vi.fn() };
  closeDrawer(dialog, opener, "fb");
  expect(dialog.close).toHaveBeenCalled();
  expect(document.activeElement).toBe(opener);
});

test("close falls back when the opener is hidden", () => {
  const { opener, fallback } = setup(false);
  closeDrawer({ open: true, close: vi.fn() }, opener, "fb");
  expect(document.activeElement).toBe(fallback);
});

test("a dialog that is not open is not closed again", () => {
  const { opener } = setup(true);
  const dialog = { open: false, close: vi.fn() };
  closeDrawer(dialog, opener, "fb");
  expect(dialog.close).not.toHaveBeenCalled();
});

test("viewport reaching 960px closes an open drawer and focuses the toggle", () => {
  let onChange: (e: { matches: boolean }) => void = () => {};
  vi.stubGlobal("matchMedia", () => ({
    addEventListener: (_: string, cb: typeof onChange) => (onChange = cb),
    removeEventListener: () => {},
  }));
  const toggle = document.createElement("button");
  toggle.id = "shell-sidebar-toggle";
  document.body.append(toggle);
  render(<NavDrawer>x</NavDrawer>);
  const dialog = document.querySelector("dialog") as HTMLDialogElement;
  const close = vi.fn();
  Object.defineProperty(dialog, "open", { value: true });
  dialog.close = close;
  onChange({ matches: true });
  expect(close).toHaveBeenCalled();
  expect(document.activeElement).toBe(toggle);
  vi.unstubAllGlobals();
});

test("trigger has aria-haspopup and no aria-expanded", () => {
  vi.stubGlobal("matchMedia", () => ({ addEventListener() {}, removeEventListener() {} }));
  render(<NavDrawer>x</NavDrawer>);
  const trigger = screen.getByRole("button", { name: "Open navigation" });
  expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
  expect(trigger.hasAttribute("aria-expanded")).toBe(false);
  vi.unstubAllGlobals();
});

test("a route change closes an open drawer and focuses main", () => {
  const main = document.createElement("main");
  main.id = "main";
  main.tabIndex = -1;
  document.body.append(main);
  vi.stubGlobal("matchMedia", () => ({ addEventListener() {}, removeEventListener() {} }));
  const mocked = vi.mocked(usePathname);
  mocked.mockReturnValue("/a");
  const { rerender } = render(<NavDrawer>x</NavDrawer>);
  const dialog = document.querySelector("dialog") as HTMLDialogElement;
  const close = vi.fn();
  Object.defineProperty(dialog, "open", { value: true });
  dialog.close = close;
  mocked.mockReturnValue("/b");
  rerender(<NavDrawer>x</NavDrawer>);
  expect(close).toHaveBeenCalled();
  expect(document.activeElement).toBe(main);
  mocked.mockReturnValue("/");
  vi.unstubAllGlobals();
});
