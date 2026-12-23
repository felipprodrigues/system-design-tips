import { readFileSync } from "node:fs";
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import ShellFrame from "./ShellFrame";
import BuyMeACoffee from "../Support/BuyMeACoffee";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.stubGlobal("matchMedia", () => ({ addEventListener() {}, removeEventListener() {} }));

afterEach(cleanup);

test("no dialog is open on first render", () => {
  const { container } = render(
    <ShellFrame brand={<a href="#home">Brand</a>} controls={<BuyMeACoffee />} sidebar={<a href="/x">Side</a>}>
      <p>Body</p>
    </ShellFrame>,
  );
  const dialogs = container.querySelectorAll("dialog");
  expect(dialogs.length).toBeGreaterThan(0);
  dialogs.forEach((d) => expect(d.hasAttribute("open")).toBe(false));
});

test("controls child rule never matches dialogs", () => {
  const css = readFileSync("src/components/Shell/ShellFrame.module.css", "utf8");
  expect(css).not.toMatch(/\.controls\s*>\s*\*/);
  expect(css).toMatch(/\.controls\s*>\s*:not\(dialog\)/);
});
