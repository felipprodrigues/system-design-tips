"use client";

import { useSyncExternalStore } from "react";
import { TONES, type Tone } from "@/design-system";
import { ASSESSMENT, DIFFICULTIES, type Difficulty } from "./assessment";

export const MAX_DESCRIPTION = 500;
const KEY = `sd-review:${ASSESSMENT.id}`;
const PATHS = new Set(ASSESSMENT.files.map((file) => file.path));
const REVIEWABLE = new Set(ASSESSMENT.files.filter((file) => !file.reference).map((file) => file.path));

export type Finding = {
  id: string;
  file: string;
  start: number;
  end: number;
  snippet: string;
  text: string;
  tone: Tone;
  createdAt: number;
  orphan?: true;
};

export type Selection = { anchor: number; start: number; end: number };
export type Draft = { selection: Selection | null; text: string; editingId?: string };
export type VariantState = { findings: Finding[]; drafts: Record<string, Draft>; copied: string[] };
export type ReviewState = {
  difficulty: Difficulty;
  file: string | null;
  variants: Record<Difficulty, VariantState>;
};

const emptyVariants = (): Record<Difficulty, VariantState> => ({
  beginner: { findings: [], drafts: {}, copied: [] },
  mid: { findings: [], drafts: {}, copied: [] },
  senior: { findings: [], drafts: {}, copied: [] },
});

const EMPTY: ReviewState = { difficulty: "senior", file: null, variants: emptyVariants() };

const isLine = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1;

function validFinding(entry: unknown): entry is Finding {
  if (typeof entry !== "object" || entry === null) return false;
  const f = entry as Record<string, unknown>;
  return (
    typeof f.id === "string" &&
    typeof f.file === "string" &&
    REVIEWABLE.has(f.file) &&
    isLine(f.start) &&
    isLine(f.end) &&
    f.end >= f.start &&
    typeof f.snippet === "string" &&
    typeof f.text === "string" &&
    TONES.includes(f.tone as Tone) &&
    typeof f.createdAt === "number" &&
    (f.orphan === undefined || f.orphan === true)
  );
}

function validSelection(entry: unknown): entry is Selection {
  if (typeof entry !== "object" || entry === null) return false;
  const s = entry as Record<string, unknown>;
  return isLine(s.anchor) && isLine(s.start) && isLine(s.end) && (s.end as number) >= (s.start as number);
}

function parseDrafts(raw: unknown, findings: Finding[]) {
  const drafts: Record<string, Draft> = {};
  if (typeof raw !== "object" || raw === null) return drafts;
  for (const [path, entry] of Object.entries(raw)) {
    if (!REVIEWABLE.has(path) || typeof entry !== "object" || entry === null) continue;
    const d = entry as Record<string, unknown>;
    if (typeof d.text !== "string" || (d.selection !== null && !validSelection(d.selection))) continue;
    const editingId = typeof d.editingId === "string" && findings.some((f) => f.id === d.editingId) ? d.editingId : undefined;
    drafts[path] = { selection: d.selection as Selection | null, text: d.text, editingId };
  }
  return drafts;
}

function parse(raw: unknown): ReviewState {
  if (Array.isArray(raw)) {
    const findings = raw.map((entry) => ({ snippet: "", ...entry })).filter(validFinding);
    return { ...EMPTY, variants: { ...emptyVariants(), senior: { findings, drafts: {}, copied: [] } } };
  }
  if (typeof raw !== "object" || raw === null) return EMPTY;
  const stored = raw as Record<string, unknown>;
  const variants = emptyVariants();
  const storedVariants = typeof stored.variants === "object" && stored.variants !== null ? (stored.variants as Record<string, unknown>) : {};
  for (const { id } of DIFFICULTIES) {
    const entry = storedVariants[id];
    if (typeof entry !== "object" || entry === null) continue;
    const v = entry as Record<string, unknown>;
    const findings = Array.isArray(v.findings) ? v.findings.filter(validFinding) : [];
    const copied = Array.isArray(v.copied) ? v.copied.filter((entry): entry is string => typeof entry === "string") : [];
    variants[id] = { findings, drafts: parseDrafts(v.drafts, findings), copied };
  }
  return {
    difficulty: DIFFICULTIES.some(({ id }) => id === stored.difficulty) ? (stored.difficulty as Difficulty) : "senior",
    file: typeof stored.file === "string" && PATHS.has(stored.file) ? stored.file : null,
    variants,
  };
}

const listeners = new Set<() => void>();
let cached: ReviewState | undefined;

function read(): ReviewState {
  if (cached) return cached;
  try {
    cached = parse(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    cached = EMPTY;
  }
  return cached;
}

function write(next: ReviewState) {
  cached = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  for (const listener of listeners) listener();
}

function invalidate(event: StorageEvent) {
  if (event.key !== null && event.key !== KEY) return;
  cached = undefined;
  for (const listener of listeners) listener();
}

function subscribe(onChange: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", invalidate);
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
    if (listeners.size === 0) window.removeEventListener("storage", invalidate);
  };
}

export const useReview = () => useSyncExternalStore(subscribe, read, () => EMPTY);

function inVariant(change: (variant: VariantState) => VariantState) {
  const state = read();
  write({ ...state, variants: { ...state.variants, [state.difficulty]: change(state.variants[state.difficulty]) } });
}

export const addFinding = (finding: Finding) =>
  inVariant((variant) => ({ ...variant, findings: [...variant.findings, finding] }));

export const updateFinding = (id: string, text: string) =>
  inVariant((variant) => ({
    ...variant,
    findings: variant.findings.map((finding) => (finding.id === id ? { ...finding, text } : finding)),
  }));

export const removeFinding = (id: string) =>
  inVariant((variant) => ({ ...variant, findings: variant.findings.filter((finding) => finding.id !== id) }));

export const setActiveFile = (file: string) => write({ ...read(), file });

export function updateDraft(file: string, change: (current: Draft) => Draft) {
  inVariant((variant) => {
    const next = change(variant.drafts[file] ?? { selection: null, text: "" });
    const { [file]: _dropped, ...rest } = variant.drafts;
    const empty = next.selection === null && next.text === "" && next.editingId === undefined;
    return { ...variant, drafts: empty ? rest : { ...rest, [file]: next } };
  });
}

export function reconcile(findings: Finding[], files: Record<string, string[]>): Finding[] {
  return findings.map(({ orphan: _orphan, ...finding }) => {
    const lines = files[finding.file];
    if (!lines) return { ...finding, orphan: true };
    if (finding.snippet === "") return finding.end <= lines.length ? finding : { ...finding, orphan: true };
    const length = finding.snippet.split("\n").length;
    const at = (i: number) => lines.slice(i, i + length).join("\n");
    if (at(finding.start - 1) === finding.snippet) return finding;
    let best = -1;
    for (let i = 0; i + length <= lines.length; i++) {
      if (at(i) === finding.snippet && (best < 0 || Math.abs(i - (finding.start - 1)) < Math.abs(best - (finding.start - 1)))) best = i;
    }
    return best < 0 ? { ...finding, orphan: true } : { ...finding, start: best + 1, end: best + length };
  });
}

export function switchDifficulty(next: Difficulty, files: Record<string, string[]>) {
  const state = read();
  if (next === state.difficulty) return;
  const source = state.variants[state.difficulty];
  const target = state.variants[next];
  const skip = new Set([...target.copied, ...target.findings.map((finding) => finding.id)]);
  const incoming = reconcile(
    source.findings.filter((finding) => !skip.has(finding.id)),
    files,
  );
  const ids = incoming.map((finding) => finding.id);
  write({
    ...state,
    difficulty: next,
    variants: {
      ...state.variants,
      [state.difficulty]: { ...source, copied: [...source.copied, ...ids] },
      [next]: { ...target, findings: [...target.findings, ...incoming], copied: [...target.copied, ...ids] },
    },
  });
}
