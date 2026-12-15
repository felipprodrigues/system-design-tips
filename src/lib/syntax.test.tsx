import { expect, test } from "vitest";
import { tokenLines } from "./syntax";

const SOURCE = "const a = 1;\n/* one\n   two */\nreturn `x\ny`;\n\n";

test("a block comment and a template literal split across lines, and the lines rejoin to the source", () => {
  const lines = tokenLines(SOURCE);

  expect(lines).toHaveLength(SOURCE.split("\n").length);
  expect(lines[1]).toEqual([{ text: "/* one", kind: "comment" }]);
  expect(lines[2]).toEqual([{ text: "   two */", kind: "comment" }]);
  expect(lines.map((line) => line.map((token) => token.text).join("")).join("\n")).toBe(SOURCE);
});
