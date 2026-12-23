import { afterEach, describe, expect, test } from "vitest";
import { THEME_INIT_SCRIPT } from "./themeInit";

const root = document.documentElement;

afterEach(() => {
  localStorage.clear();
  root.removeAttribute("data-sidebar");
});

function run(raw: string | null) {
  localStorage.clear();
  if (raw !== null) localStorage.setItem("sd-nav-collapsed", raw);
  new Function(THEME_INIT_SCRIPT)();
}

describe("theme-init sidebar flag", () => {
  test("collapsed when the list holds sidebar", () => {
    run('["a","sidebar"]');
    expect(root.dataset.sidebar).toBe("collapsed");
  });

  test.each([null, "[]", '["a"]', '"sidebar"', "null", "{", "7"])("untouched for %s", (raw) => {
    run(raw);
    expect(root.dataset.sidebar).toBeUndefined();
  });
});
