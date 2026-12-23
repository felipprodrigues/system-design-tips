/* Run: pnpm test
   WCAG 2.2 contrast of the text and focus colours in tokens.css, both themes. */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

type Rgb = [number, number, number];
type Rgba = [...Rgb, number];

const css = readFileSync(join(process.cwd(), "src/styles/tokens.css"), "utf8");
const [darkBlock, lightBlock] = css.split(':root[data-theme="light"]');

function parse(value: string): Rgba {
  const hex = value.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [n >> 16, (n >> 8) & 255, n & 255, 1];
  }
  const rgba = value.match(/^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/);
  assert.ok(rgba, `unparseable colour: ${value}`);
  return [Number(rgba[1]), Number(rgba[2]), Number(rgba[3]), Number(rgba[4])];
}

function themeToken(block: string, theme: string) {
  return (name: string): Rgba => {
    const match = block.match(new RegExp(`${name}\\s*:\\s*([^;]+);`));
    const fallback = darkBlock.match(new RegExp(`${name}\\s*:\\s*([^;]+);`));
    const value = (match ?? fallback)?.[1].trim();
    assert.ok(value, `${name} missing in ${theme}`);
    return parse(value);
  };
}

function over(top: Rgba, base: Rgba): Rgb {
  const [r, g, b, a] = top;
  return [0, 1, 2].map((i) => [r, g, b][i] * a + base[i] * (1 - a)) as Rgb;
}

function luminance(rgb: Rgb) {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(fg: Rgb, bg: Rgb) {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

for (const [theme, block] of [["dark", darkBlock], ["light", lightBlock]] as const) {
  const token = themeToken(block, theme);
  const bg = token("--sd-bg");
  const surface = token("--sd-surface");
  const surface2 = token("--sd-surface2");
  const wash = token("--sd-accent-wash");
  const grounds: [string, Rgb][] = [
    ["--sd-bg", [bg[0], bg[1], bg[2]]],
    ["--sd-surface", [surface[0], surface[1], surface[2]]],
    ["--sd-surface2", [surface2[0], surface2[1], surface2[2]]],
    ["--sd-accent-wash over --sd-surface", over(wash, surface)],
    ["--sd-accent-wash over --sd-surface2", over(wash, surface2)],
  ];

  const check = (fgName: string, min: number, names: string[]) => {
    const fg = token(fgName);
    for (const [name, ground] of grounds.filter(([n]) => names.includes(n))) {
      const got = ratio([fg[0], fg[1], fg[2]], ground);
      assert.ok(got >= min, `${theme}: ${fgName} on ${name} is ${got.toFixed(2)}:1, needs ${min}:1`);
    }
  };
  const all = grounds.map(([n]) => n);

  check("--sd-accent-text", 4.5, all);
  check("--sd-muted", 4.5, ["--sd-bg", "--sd-surface"]);
  for (const kind of ["keyword", "string", "number", "comment", "fn", "tag"]) {
    check(`--sd-code-${kind}`, 4.5, all);
  }
  check("--sd-done", 3, all);
  check("--sd-accent", 3, all);
}
