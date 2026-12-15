import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { renderWithStorage } from "@/test/appTestUtils";
import CodeReview, { type ReviewFile } from "./CodeReview";
import { MAX_DESCRIPTION } from "./findings";

const scrollIntoView = vi.fn();

beforeEach(() => {
  Element.prototype.scrollIntoView = scrollIntoView;
  Element.prototype.setPointerCapture = vi.fn();
  Element.prototype.releasePointerCapture = vi.fn();
  Element.prototype.hasPointerCapture = vi.fn(() => true);
});

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(document, "elementFromPoint");
  scrollIntoView.mockClear();
});

const KEY = "sd-review:leave-desk";

const savedFindings = (): unknown[] => JSON.parse(localStorage.getItem(KEY) ?? "{}").variants?.senior?.findings ?? [];

const lines = (count: number) => Array.from({ length: count }, (_, i) => [{ text: `line ${i + 1}` }]);

const FILES: ReviewFile[] = [
  { path: "app/manager/actions.ts", lines: lines(6) },
  { path: "app/requests/actions.ts", lines: lines(6) },
  { path: "lib/db.ts", reference: true, lines: lines(6) },
];

const VARIANTS = { beginner: FILES, mid: FILES, senior: FILES };

const seeded = (over: Record<string, unknown> = {}) => ({
  id: "f1",
  file: "app/manager/actions.ts",
  start: 2,
  end: 3,
  text: "Seeded finding",
  tone: "warm",
  createdAt: 1,
  ...over,
});

const line = (n: number) => screen.getByRole("button", { name: `Line ${n}` });
const box = () => screen.getByRole("textbox") as HTMLTextAreaElement;
const edit = (name = /^Edit/) => screen.getByRole("button", { name });
const save = () => screen.getByRole("button", { name: "Save" });
const tab = (name: RegExp) => screen.getByRole("tab", { name });
const describe = (text: string) => fireEvent.change(box(), { target: { value: text } });

function saveFinding(text: string) {
  describe(text);
  fireEvent.click(save());
}

test("arrow keys move between tabs, wrapping at the ends", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />);
  const [first, second, third] = screen.getAllByRole("tab");

  fireEvent.keyDown(first, { key: "ArrowRight" });
  expect(second.getAttribute("aria-selected")).toBe("true");
  expect(document.activeElement).toBe(second);

  fireEvent.keyDown(second, { key: "ArrowLeft" });
  fireEvent.keyDown(first, { key: "ArrowLeft" });
  expect(third.getAttribute("aria-selected")).toBe("true");
});

test("a click selects a line and a shift-click extends it to a range", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />);

  fireEvent.click(line(2));
  expect(line(2).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByText("app/manager/actions.ts:2")).toBeTruthy();

  fireEvent.click(line(4), { shiftKey: true });
  expect(line(3).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByText("app/manager/actions.ts:2-4")).toBeTruthy();

  fireEvent.keyDown(line(4), { key: "Escape" });
  expect(line(3).getAttribute("aria-pressed")).toBe("false");
});

test("shift with the arrow keys extends the selection from the focused line", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />);

  fireEvent.keyDown(line(2), { key: "ArrowDown", shiftKey: true });
  expect(screen.getByText("app/manager/actions.ts:2-3")).toBeTruthy();
  fireEvent.keyDown(line(3), { key: "ArrowDown", shiftKey: true });
  expect(screen.getByText("app/manager/actions.ts:2-4")).toBeTruthy();
});

test("Save is disabled without a selection or a description", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />);
  expect((save() as HTMLButtonElement).disabled).toBe(true);

  describe("Only text");
  expect((save() as HTMLButtonElement).disabled).toBe(true);

  fireEvent.click(line(1));
  expect((save() as HTMLButtonElement).disabled).toBe(false);

  describe("   ");
  expect((save() as HTMLButtonElement).disabled).toBe(true);
});

test("the counter follows the text and the input is capped", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />);

  describe("abcd");
  expect(screen.getByText(`4 / ${MAX_DESCRIPTION}`)).toBeTruthy();
  expect(box().maxLength).toBe(MAX_DESCRIPTION);
});

test("a saved finding clears the input, keeps its annotation and matches the gutter tone", () => {
  const { container } = renderWithStorage(<CodeReview variants={VARIANTS} />);

  fireEvent.click(line(1));
  fireEvent.click(line(2), { shiftKey: true });
  saveFinding("Missing auth check");

  const item = screen.getByText("Missing auth check").closest<HTMLElement>("[data-finding]")!;
  const bars = container.querySelectorAll<HTMLElement>("[data-line] [data-finding]");
  expect(bars).toHaveLength(2);
  for (const bar of bars) {
    expect(bar.style.getPropertyValue("--ds-tone")).toBe(item.style.getPropertyValue("--ds-tone"));
  }
  expect(box().value).toBe("");
  expect(line(1).getAttribute("aria-pressed")).toBe("false");
  expect(savedFindings()).toHaveLength(1);
  expect(screen.getByRole("status").textContent).toBe("Finding saved");
});

test("Next file is offered after Save and is optional", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />);
  expect(screen.queryByRole("button", { name: "Next file" })).toBeNull();

  fireEvent.click(line(1));
  saveFinding("First");
  expect(tab(/manager\/actions/).getAttribute("aria-selected")).toBe("true");

  fireEvent.click(screen.getByRole("button", { name: "Next file" }));
  expect(tab(/requests\/actions/).getAttribute("aria-selected")).toBe("true");
  expect(screen.queryByRole("button", { name: "Next file" })).toBeNull();
});

const moves: [string, () => void][] = [
  ["typing", () => describe("typing again")],
  ["a new selection", () => fireEvent.click(line(4))],
  ["a tab switch", () => fireEvent.click(tab(/requests\/actions/))],
  ["Edit", () => fireEvent.click(edit())],
];

test.each(moves)("Next file goes away on %s, and so does the saved status", (_, move) => {
  renderWithStorage(<CodeReview variants={VARIANTS} />);
  fireEvent.click(line(1));
  saveFinding("First");
  expect(screen.getByRole("button", { name: "Next file" })).toBeTruthy();

  move();
  expect(screen.queryByRole("button", { name: "Next file" })).toBeNull();
  expect(screen.getByRole("status").textContent).toBe("");
});

test("the panel lists only the active file's findings", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />, {
    [KEY]: [seeded(), seeded({ id: "f2", file: "app/requests/actions.ts", text: "Other file" })],
  });

  expect(screen.getByText("Seeded finding")).toBeTruthy();
  expect(screen.queryByText("Other file")).toBeNull();

  fireEvent.click(tab(/requests\/actions/));
  expect(screen.getByText("Other file")).toBeTruthy();
  expect(screen.queryByText("Seeded finding")).toBeNull();
});

test("an unfinished draft survives a tab switch", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />);

  fireEvent.click(line(2));
  fireEvent.click(line(3), { shiftKey: true });
  describe("half written");

  fireEvent.click(tab(/requests\/actions/));
  expect(box().value).toBe("");
  expect(line(2).getAttribute("aria-pressed")).toBe("false");

  fireEvent.click(tab(/manager\/actions/));
  expect(box().value).toBe("half written");
  expect(line(2).getAttribute("aria-pressed")).toBe("true");
  expect(line(3).getAttribute("aria-pressed")).toBe("true");
});

test("picking a finding scrolls to and emphasises its range, and survives a tab round-trip", () => {
  const { container } = renderWithStorage(<CodeReview variants={VARIANTS} />, { [KEY]: [seeded()] });
  expect(container.querySelector("[data-emphasis]")).toBeNull();

  fireEvent.click(screen.getByText("Seeded finding"));
  const emphasised = [...container.querySelectorAll("[data-emphasis]")].map((row) => row.getAttribute("data-line"));
  expect(emphasised).toEqual(["2", "3"]);
  expect(scrollIntoView).toHaveBeenCalledTimes(1);

  fireEvent.click(tab(/requests\/actions/));
  expect(container.querySelector("[data-emphasis]")).toBeNull();
  fireEvent.click(tab(/manager\/actions/));
  expect(container.querySelectorAll("[data-line] [data-finding]")).toHaveLength(2);
});

test("a finding past the end of its file is flagged, not hidden", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />, { [KEY]: [seeded({ end: 99 })] });

  expect(screen.getByText("Seeded finding")).toBeTruthy();
  expect(screen.getByText("Out of range")).toBeTruthy();
});

test("Edit loads a finding into the input and Save updates it in place", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />, { [KEY]: [seeded()] });

  fireEvent.click(edit());
  expect(box().value).toBe("Seeded finding");
  saveFinding("Reworded");

  expect(screen.getByText("Reworded")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
  expect((line(5) as HTMLButtonElement).disabled).toBe(false);
  expect(savedFindings()).toHaveLength(1);
});

test("a new finding takes the first tone no surviving finding uses", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />, {
    [KEY]: [
      seeded({ id: "a", tone: "accent", start: 2, end: 3 }),
      seeded({ id: "b", tone: "warm", start: 4, end: 4 }),
      seeded({ id: "c", tone: "violet", start: 5, end: 5 }),
    ],
  });
  fireEvent.click(screen.getByRole("button", { name: "Remove finding 1 at 2-3" }));

  fireEvent.click(line(6));
  saveFinding("New one");
  const item = screen.getByText("New one").closest<HTMLElement>("[data-finding]")!;
  expect(item.style.getPropertyValue("--ds-tone")).toBe("var(--sd-accent)");
});

test("Escape inside the textarea keeps the selection and the typed text", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />);

  fireEvent.click(line(1));
  describe("draft");
  fireEvent.keyDown(box(), { key: "Escape" });
  expect(box().value).toBe("draft");
  expect(line(1).getAttribute("aria-pressed")).toBe("true");
});

test("findings in storage come back on load; junk and reference-file entries are dropped", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />, {
    [KEY]: [seeded(), seeded({ id: "f2", file: "lib/db.ts" }), seeded({ id: "f4", tone: "nope" }), "junk"],
  });

  expect(screen.getAllByText("Seeded finding")).toHaveLength(1);
});

test("the reference tab has no selectable gutter and no input", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />);

  fireEvent.click(tab(/lib\/db\.ts/));
  expect(screen.queryByRole("button", { name: "Line 1" })).toBeNull();
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.getByText(/Read-only context/)).toBeTruthy();
});

test("removing a finding removes its row and its highlight", () => {
  const { container } = renderWithStorage(<CodeReview variants={VARIANTS} />, { [KEY]: [seeded()] });
  expect(container.querySelectorAll("[data-line] [data-finding]")).toHaveLength(2);

  fireEvent.click(screen.getByRole("button", { name: "Remove finding 1 at 2-3" }));
  expect(screen.queryByText("Seeded finding")).toBeNull();
  expect(container.querySelectorAll("[data-finding]")).toHaveLength(0);
  expect(savedFindings()).toEqual([]);
});

test("Edit is disabled while a description is in progress, so nothing is overwritten", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />, { [KEY]: [seeded()] });

  fireEvent.click(line(5));
  describe("in progress");
  expect(edit().getAttribute("aria-disabled")).toBe("true");
  expect(edit().getAttribute("aria-describedby")).toBeTruthy();
  expect(screen.getByText(/Save or cancel the description/)).toBeTruthy();
  fireEvent.click(edit());
  expect(box().value).toBe("in progress");
});

test("while editing, the gutter is locked and Cancel is the way out", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />, { [KEY]: [seeded()] });

  fireEvent.click(edit());
  expect(document.activeElement).toBe(box());
  expect(scrollIntoView).not.toHaveBeenCalled();
  expect((line(5) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.keyDown(document.body, { key: "Escape" });
  expect(screen.getByText("Editing")).toBeTruthy();
  expect(screen.getByText("app/manager/actions.ts:2-3")).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(box().value).toBe("");
  expect(document.activeElement).toBe(box());
  expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
  expect((line(5) as HTMLButtonElement).disabled).toBe(false);
  expect(screen.getByText("Seeded finding")).toBeTruthy();
});

test("a stored description longer than the limit loads intact", () => {
  const long = "x".repeat(MAX_DESCRIPTION + 40);
  renderWithStorage(<CodeReview variants={VARIANTS} />, { [KEY]: [seeded({ text: long })] });

  expect(screen.getByText(long)).toBeTruthy();
});

test("every difficulty is selectable; the help dialog has a title, closes, and Escape in it keeps the selection", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />);

  expect((screen.getByRole("button", { name: "Beginner" }) as HTMLButtonElement).disabled).toBe(false);
  expect(screen.getByRole("button", { name: "Senior" }).getAttribute("aria-pressed")).toBe("true");

  fireEvent.click(line(1));
  fireEvent.click(screen.getByRole("button", { name: "How to interact" }));
  expect(screen.getByRole("dialog")).toBeTruthy();
  expect(screen.getByRole("heading", { name: "How to interact" })).toBeTruthy();

  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  expect(line(1).getAttribute("aria-pressed")).toBe("true");
  expect(screen.queryByRole("dialog")).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "How to interact" }));
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

const mouse = { button: 0, buttons: 1, pointerId: 1, pointerType: "mouse" };
const text = (n: number) => screen.getByText(`line ${n}`);

function over(target: Element | null) {
  document.elementFromPoint = () => target;
}

function rowOf(container: HTMLElement, n: number) {
  return container.querySelector(`[data-line="${n}"]`)!;
}

function drag(container: HTMLElement, from: number, to: number) {
  const code = rowOf(container, from).parentElement!;
  fireEvent.pointerDown(text(from), mouse);
  over(rowOf(container, to));
  fireEvent.pointerMove(code, mouse);
  fireEvent.pointerUp(code, mouse);
}

const pressed = (n: number) => line(n).getAttribute("aria-pressed") === "true";

test("dragging across lines selects the block, downward or upward", () => {
  const { container } = renderWithStorage(<CodeReview variants={VARIANTS} />);

  drag(container, 2, 4);
  expect(screen.getByText("app/manager/actions.ts:2-4")).toBeTruthy();
  expect([1, 2, 3, 4, 5].map(pressed)).toEqual([false, true, true, true, false]);

  drag(container, 5, 3);
  expect(screen.getByText("app/manager/actions.ts:3-5")).toBeTruthy();
});

test("a click in the code text selects that single line, and a gutter click is handled once without capture", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />);

  fireEvent.pointerDown(text(3), mouse);
  fireEvent.pointerUp(text(3), mouse);
  expect(screen.getByText("app/manager/actions.ts:3")).toBeTruthy();

  fireEvent.pointerDown(line(2), mouse);
  fireEvent.pointerUp(line(2), mouse);
  fireEvent.click(line(2));
  expect(pressed(2)).toBe(true);
  expect(pressed(3)).toBe(false);
  expect(Element.prototype.setPointerCapture).not.toHaveBeenCalled();
});

test("a drag captures the pointer only once it moves, and ends on the container", () => {
  const { container } = renderWithStorage(<CodeReview variants={VARIANTS} />);
  const code = rowOf(container, 2).parentElement!;

  fireEvent.pointerDown(line(2), mouse);
  expect(Element.prototype.setPointerCapture).not.toHaveBeenCalled();
  over(rowOf(container, 4));
  fireEvent.pointerMove(code, mouse);
  fireEvent.pointerMove(code, mouse);
  expect(Element.prototype.setPointerCapture).toHaveBeenCalledTimes(1);
  fireEvent.pointerUp(code, mouse);
  fireEvent.click(code);
  expect(screen.getByText("app/manager/actions.ts:2-4")).toBeTruthy();
  expect(document.activeElement).toBe(line(4));
});

test("after a mouse click on a gutter button, Shift+ArrowDown extends and moves focus", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />);

  fireEvent.click(line(2));
  expect(document.activeElement).toBe(line(2));
  fireEvent.keyDown(document.activeElement!, { key: "ArrowDown", shiftKey: true });
  expect(screen.getByText("app/manager/actions.ts:2-3")).toBeTruthy();
  expect(document.activeElement).toBe(line(3));
});

test("a shift-click in the code text extends from the existing anchor", () => {
  renderWithStorage(<CodeReview variants={VARIANTS} />);

  fireEvent.click(line(2));
  fireEvent.pointerDown(text(4), { ...mouse, shiftKey: true });
  fireEvent.pointerUp(text(4), { ...mouse, shiftKey: true });
  expect(screen.getByText("app/manager/actions.ts:2-4")).toBeTruthy();
});

test("the right and middle buttons never start a drag", () => {
  const { container } = renderWithStorage(<CodeReview variants={VARIANTS} />);
  const code = rowOf(container, 2).parentElement!;

  for (const button of [1, 2]) {
    fireEvent.pointerDown(text(2), { ...mouse, button });
    over(rowOf(container, 4));
    fireEvent.pointerMove(code, mouse);
    fireEvent.pointerUp(code, mouse);
  }
  expect(screen.queryByText(/app\/manager\/actions.ts:/)).toBeNull();
  expect(Element.prototype.setPointerCapture).not.toHaveBeenCalled();
});

test("a long line stays one row with one line number and one gutter button", () => {
  const long = [[{ text: "x".repeat(400) }], [{ text: "short" }]];
  const { container } = renderWithStorage(<CodeReview variants={{ beginner: [{ path: "app/manager/actions.ts", lines: long }], mid: [], senior: [{ path: "app/manager/actions.ts", lines: long }] }} />);

  expect(container.querySelectorAll("[data-line]")).toHaveLength(2);
  expect(screen.getAllByRole("button", { name: "Line 1" })).toHaveLength(1);
  expect(rowOf(container, 1).textContent).toBe(`1${"x".repeat(400)}`);
});

test("a drag that leaves the viewer keeps the last range and ends on release", () => {
  const { container } = renderWithStorage(<CodeReview variants={VARIANTS} />);
  const code = rowOf(container, 2).parentElement!;

  fireEvent.pointerDown(text(2), mouse);
  over(rowOf(container, 3));
  fireEvent.pointerMove(code, mouse);
  over(document.body);
  fireEvent.pointerMove(code, mouse);
  expect(screen.getByText("app/manager/actions.ts:2-3")).toBeTruthy();

  fireEvent.pointerUp(code, mouse);
  over(rowOf(container, 5));
  fireEvent.pointerMove(code, mouse);
  expect(screen.getByText("app/manager/actions.ts:2-3")).toBeTruthy();
});

test("a drag stops when the button is no longer held", () => {
  const { container } = renderWithStorage(<CodeReview variants={VARIANTS} />);
  const code = rowOf(container, 2).parentElement!;

  fireEvent.pointerDown(text(2), mouse);
  over(rowOf(container, 3));
  fireEvent.pointerMove(code, { ...mouse, buttons: 0 });
  expect(screen.queryByText("app/manager/actions.ts:2-3")).toBeNull();
});

test("touch pointers never start a drag", () => {
  const { container } = renderWithStorage(<CodeReview variants={VARIANTS} />);
  const code = rowOf(container, 2).parentElement!;

  fireEvent.pointerDown(text(2), { ...mouse, pointerType: "touch" });
  over(rowOf(container, 4));
  fireEvent.pointerMove(code, { ...mouse, pointerType: "touch" });
  expect(screen.queryByText(/app\/manager\/actions.ts:/)).toBeNull();
});

test("dragging is ignored while editing", () => {
  const { container } = renderWithStorage(<CodeReview variants={VARIANTS} />, { [KEY]: [seeded()] });

  fireEvent.click(edit());
  drag(container, 5, 6);
  expect(screen.getByText("app/manager/actions.ts:2-3")).toBeTruthy();
  expect(Element.prototype.setPointerCapture).not.toHaveBeenCalled();
});

test("dragging on the reference tab does nothing", () => {
  const { container } = renderWithStorage(<CodeReview variants={VARIANTS} />);

  fireEvent.click(tab(/lib\/db\.ts/));
  drag(container, 1, 3);
  expect(Element.prototype.setPointerCapture).not.toHaveBeenCalled();
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(container.querySelector("[data-emphasis]")).toBeNull();
});

test("a drag in one file leaves another file's draft intact", () => {
  const { container } = renderWithStorage(<CodeReview variants={VARIANTS} />);

  fireEvent.click(line(1));
  describe("draft A");

  fireEvent.click(tab(/requests\/actions/));
  drag(container, 2, 3);
  expect(screen.getByText("app/requests/actions.ts:2-3")).toBeTruthy();

  fireEvent.click(tab(/manager\/actions/));
  expect(box().value).toBe("draft A");
  expect(pressed(1)).toBe(true);
  expect(pressed(2)).toBe(false);
});
