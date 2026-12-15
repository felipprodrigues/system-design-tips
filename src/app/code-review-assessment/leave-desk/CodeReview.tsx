"use client";

import { Dialog } from "@base-ui/react/dialog";
import clsx from "clsx";
import { type KeyboardEvent, type MouseEvent, type PointerEvent, useEffect, useId, useRef, useState } from "react";
import { Badge, Button, Chip, ChipGroup, PanelNote, toneVars, type Tone } from "@/design-system";
import type { Token } from "@/lib/syntax";
import { ASSESSMENT, DIFFICULTIES, type Difficulty } from "./assessment";
import {
  type Draft,
  type Finding,
  type Selection,
  MAX_DESCRIPTION,
  addFinding,
  removeFinding,
  setActiveFile,
  switchDifficulty,
  updateDraft,
  updateFinding,
  useReview,
} from "./findings";
import styles from "./codeReview.module.css";

const PALETTE: Tone[] = ["accent", "warm", "violet", "pink", "done", "danger"];

const STEPS = [
  "Open a file tab and read the code. The last tab is read-only context.",
  "Select a line number, then shift-click another (or press Shift with the Up or Down arrow) to select a block.",
  "Describe what is wrong and why, then press Save. The range stays highlighted and the finding joins the panel.",
  "Move on with Next file, or pick any tab. Unfinished text is kept for each file.",
  "Findings stay in this browser. Validating them will come in a later release.",
];

export type ReviewFile = { path: string; reference?: true; lines: Token[][] };

type Range = { start: number; end: number };

const NO_DRAFT: Draft = { selection: null, text: "", editingId: undefined };

const lineText = (tokens: Token[]) => tokens.map((token) => token.text).join("");

const rangeText = ({ start, end }: Range) => (start === end ? `${start}` : `${start}-${end}`);

const label = (file: string, { start, end }: Range) => `${file}:${rangeText({ start, end })}`;

function Help() {
  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button variant="ghost" />}>How to interact</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className={styles.backdrop} />
        <Dialog.Popup className={styles.popup}>
          <div className={styles.popupHead}>
            <Dialog.Title className={styles.popupTitle}>How to interact</Dialog.Title>
            <Dialog.Close className={styles.close} aria-label="Close">
              ✕
            </Dialog.Close>
          </div>
          <ol className={styles.steps}>
            {STEPS.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function CodeView({
  file,
  findings,
  selection,
  emphasis,
  locked,
  onPick,
  onExtend,
  onDrag,
  onDragEnd,
}: {
  file: ReviewFile;
  findings: Finding[];
  selection: Selection | null;
  emphasis: Range | null;
  locked: boolean;
  onPick: (line: number, extend: boolean) => void;
  onExtend: (line: number, step: number) => void;
  onDrag: (anchor: number, line: number) => void;
  onDragEnd: (line: number) => void;
}) {
  const drag = useRef<{ anchor: number; last: number; moved: boolean } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const selectable = !file.reference && !locked;

  function lineAt(target: EventTarget | Element | null) {
    const row = target instanceof Element ? target.closest<HTMLElement>("[data-line]") : null;
    return row && root.current?.contains(row) ? Number(row.dataset.line) : null;
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    const anchor = lineAt(event.target);
    if (!selectable || event.button !== 0 || event.pointerType === "touch" || anchor === null) return;
    drag.current = { anchor, last: anchor, moved: false };
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    if (event.buttons === 0) {
      drag.current = null;
      return;
    }
    const line = lineAt(document.elementFromPoint(event.clientX, event.clientY));
    if (line === null || (!drag.current.moved && line === drag.current.anchor)) return;
    if (!drag.current.moved) event.currentTarget.setPointerCapture(event.pointerId);
    drag.current.moved = true;
    drag.current.last = line;
    onDrag(drag.current.anchor, line);
  }

  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    const finished = drag.current;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!finished || event.type !== "pointerup") return;
    if (finished.moved) {
      onDragEnd(finished.last);
      return;
    }
    const onGutter = event.target instanceof Element && event.target.closest("button") !== null;
    if (!onGutter) onPick(finished.anchor, event.shiftKey);
  }

  return (
    <div
      ref={root}
      className={clsx(styles.code, selectable && styles.selectable)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
    >
      {file.lines.map((tokens, i) => {
        const n = i + 1;
        const covering = findings.filter((f) => f.start <= n && n <= f.end);
        const newest = covering.at(-1);
        const selected = selection !== null && selection.start <= n && n <= selection.end;
        const emphasised = emphasis !== null && emphasis.start <= n && n <= emphasis.end;

        return (
          <div
            key={n}
            data-line={n}
            data-emphasis={emphasised || undefined}
            className={clsx(styles.row, newest && styles.covered, selected && styles.selected)}
            style={newest && toneVars(newest.tone)}
          >
            <span className={styles.bars} aria-hidden="true">
              {covering.map((f) => (
                <span key={f.id} className={styles.bar} data-finding={f.id} style={toneVars(f.tone)} />
              ))}
            </span>
            {file.reference ? (
              <span className={styles.num}>{n}</span>
            ) : (
              <button
                type="button"
                className={styles.num}
                aria-pressed={selected}
                aria-label={`Line ${n}`}
                disabled={locked}
                onClick={(event: MouseEvent) => onPick(n, event.shiftKey)}
                onKeyDown={(event: KeyboardEvent) => {
                  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
                  if (!event.shiftKey || !step) return;
                  event.preventDefault();
                  onExtend(n, step);
                }}
              >
                {n}
              </button>
            )}
            <code className={styles.line}>
              {tokens.length === 0
                ? " "
                : tokens.map((token, j) => (
                    <span key={j} className={token.kind && styles[token.kind]}>
                      {token.text}
                    </span>
                  ))}
            </code>
          </div>
        );
      })}
    </div>
  );
}

export default function CodeReview({ variants }: { variants: Record<Difficulty, ReviewFile[]> }) {
  const review = useReview();
  const [switchTo, setSwitchTo] = useState<Difficulty>("senior");
  const [switchOpen, setSwitchOpen] = useState(false);
  const [emphasis, setEmphasis] = useState<(Range & { file: string }) | null>(null);
  const [scrollTo, setScrollTo] = useState<{ line: number } | null>(null);
  const [focusLine, setFocusLine] = useState<{ line: number; keepView?: true } | null>(null);
  const [status, setStatus] = useState("");
  const [offerNext, setOfferNext] = useState(false);
  const files = variants[review.difficulty];
  const { findings, drafts } = review.variants[review.difficulty];
  const at = Math.max(0, files.findIndex((candidate) => candidate.path === review.file));
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const file = files[at];
  const draft = drafts[file.path] ?? NO_DRAFT;
  const { selection, text } = draft;
  const inFile = findings.filter((f) => f.file === file.path);
  const next = files[at + 1] && !files[at + 1].reference ? files[at + 1] : undefined;
  const editing = draft.editingId !== undefined;
  const busy = editing || text.trim() !== "";
  const editedFinding = findings.find((f) => f.id === draft.editingId);
  const canSave = (selection !== null || editedFinding !== undefined) && text.trim() !== "";

  useEffect(() => {
    if (!scrollTo) return;
    panel.current?.querySelector(`[data-line="${scrollTo.line}"]`)?.scrollIntoView({ block: "center" });
  }, [scrollTo]);

  useEffect(() => {
    if (!focusLine) return;
    panel.current?.querySelector<HTMLElement>(`[data-line="${focusLine.line}"] button`)?.focus({ preventScroll: focusLine.keepView });
  }, [focusLine]);

  useEffect(() => {
    if (!selection || editing) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      const outside = event.target instanceof Element && !event.target.closest("[role=dialog]");
      if (event.key === "Escape" && !event.defaultPrevented && outside && !(event.target instanceof HTMLTextAreaElement)) {
        patch(file.path, { selection: null });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selection, editing, file.path]);

  function patchWith(change: (current: Draft) => Partial<Draft>) {
    updateDraft(file.path, (current) => ({ ...current, ...change(current) }));
  }

  function patch(path: string, change: Partial<Draft>) {
    updateDraft(path, (current) => ({ ...current, ...change }));
  }

  function confirmSwitch() {
    const lines = Object.fromEntries(variants[switchTo].map((candidate) => [candidate.path, candidate.lines.map(lineText)]));
    switchDifficulty(switchTo, lines);
    setSwitchOpen(false);
    setEmphasis(null);
    setOfferNext(false);
    setStatus(`Switched to ${DIFFICULTIES.find(({ id }) => id === switchTo)?.label}`);
  }

  function open(index: number) {
    setActiveFile(files[index].path);
    setEmphasis(null);
    setOfferNext(false);
    setStatus("");
  }

  function onTabKeyDown(event: KeyboardEvent, i: number) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const target = (i + step + files.length) % files.length;
    open(target);
    tabs.current[target]?.focus();
  }

  function select(change: (current: Selection | null) => Selection | null) {
    if (editing) return;
    setEmphasis(null);
    setOfferNext(false);
    setStatus("");
    patchWith((current) => ({ selection: change(current.selection) }));
  }

  function pick(line: number, extend: boolean) {
    setFocusLine({ line, keepView: true });
    select((current) => {
      if (current && extend) {
        return { anchor: current.anchor, start: Math.min(current.anchor, line), end: Math.max(current.anchor, line) };
      }
      if (current && current.start === line && current.end === line) return null;
      return { anchor: line, start: line, end: line };
    });
  }

  function extend(from: number, step: number) {
    const target = Math.min(Math.max(from + step, 1), file.lines.length);
    select((current) => {
      const anchor = current?.anchor ?? from;
      return { anchor, start: Math.min(anchor, target), end: Math.max(anchor, target) };
    });
    setFocusLine({ line: target });
  }

  function dragSelect(anchor: number, line: number) {
    select(() => ({ anchor, start: Math.min(anchor, line), end: Math.max(anchor, line) }));
  }

  function show(finding: Finding) {
    if (finding.orphan) return;
    setEmphasis({ file: finding.file, start: finding.start, end: finding.end });
    setScrollTo({ line: finding.start });
  }

  function edit(finding: Finding) {
    if (busy) return;
    patch(file.path, {
      selection: finding.orphan ? null : { anchor: finding.start, start: finding.start, end: finding.end },
      text: finding.text,
      editingId: finding.id,
    });
    setOfferNext(false);
    setStatus("");
    if (!finding.orphan) setEmphasis({ file: finding.file, start: finding.start, end: finding.end });
    input.current?.focus();
  }

  function remove(finding: Finding) {
    removeFinding(finding.id);
    if (draft.editingId === finding.id) patch(file.path, NO_DRAFT);
    setStatus("Finding removed");
  }

  function save() {
    if (!canSave) return;
    if (draft.editingId) {
      updateFinding(draft.editingId, text.trim());
      setStatus("Finding updated");
    } else if (selection) {
      addFinding({
        id: crypto.randomUUID(),
        file: file.path,
        start: selection.start,
        end: selection.end,
        snippet: file.lines.slice(selection.start - 1, selection.end).map(lineText).join("\n"),
        text: text.trim(),
        tone: PALETTE.find((tone) => !findings.some((f) => f.tone === tone)) ?? PALETTE[findings.length % PALETTE.length],
        createdAt: Date.now(),
      });
      setStatus("Finding saved");
    }
    patch(file.path, NO_DRAFT);
    setOfferNext(true);
    input.current?.focus();
  }

  const emphasisHere = emphasis && emphasis.file === file.path ? emphasis : null;

  return (
    <div className={styles.review}>
      <div className={styles.header}>
        <h1 className={styles.title}>{ASSESSMENT.title}</h1>
        <ChipGroup label="Difficulty">
          {DIFFICULTIES.map(({ id: level, label: name }) => (
            <Chip key={level} pressed={level === review.difficulty} onClick={() => {
                if (level === review.difficulty) return;
                setSwitchTo(level);
                setSwitchOpen(true);
              }}>
              {name}
            </Chip>
          ))}
        </ChipGroup>
        <Help />
      </div>

      <Dialog.Root open={switchOpen} onOpenChange={setSwitchOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className={styles.backdrop} />
          <Dialog.Popup className={styles.popup}>
            <Dialog.Title className={styles.popupTitle}>
              Switch to {DIFFICULTIES.find(({ id: level }) => level === switchTo)?.label}?
            </Dialog.Title>
            <Dialog.Description className={styles.dialogText}>
              The source code and the expected issues may change. Your saved findings are kept: those that still match the
              code are moved to where it now is, and those that cannot be matched are kept with their text and flagged.
              Going back restores this version. Findings are copied once; later edits stay in each level.
            </Dialog.Description>
            <div className={styles.actions}>
              <Button variant="secondary" onClick={confirmSwitch}>
                Confirm
              </Button>
              <Button variant="ghost" onClick={() => setSwitchOpen(false)}>
                Cancel
              </Button>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      <details className={styles.brief}>
        <summary>Briefing: {ASSESSMENT.branch}</summary>
        <p className={styles.briefLabel}>Why</p>
        <ul>
          {ASSESSMENT.why.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className={styles.briefLabel}>What changed</p>
        <ul>
          {ASSESSMENT.changes.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className={styles.briefLabel}>Checklist</p>
        <ul>
          {ASSESSMENT.checklist.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </details>

      <div className={styles.grid}>
        <div className={styles.work}>
          <div role="tablist" aria-label="Changed files" className={styles.tabs}>
            {files.map((candidate, i) => (
              <button
                key={candidate.path}
                ref={(node) => {
                  tabs.current[i] = node;
                }}
                type="button"
                role="tab"
                id={`${id}-tab-${i}`}
                aria-selected={i === at}
                aria-controls={`${id}-panel`}
                tabIndex={i === at ? 0 : -1}
                className={styles.tab}
                onClick={() => open(i)}
                onKeyDown={(event) => onTabKeyDown(event, i)}
              >
                {candidate.path}
                {candidate.reference ? (
                  <Badge variant="outline">Reference</Badge>
                ) : (
                  <span className={styles.count}>{findings.filter((f) => f.file === candidate.path).length}</span>
                )}
              </button>
            ))}
          </div>

          <div ref={panel} role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${at}`} className={styles.panel}>
            {file.reference && <PanelNote>Read-only context for the PR. Findings go on the changed files.</PanelNote>}
            <CodeView
              file={file}
              findings={inFile.filter((f) => !f.orphan)}
              selection={selection}
              emphasis={emphasisHere}
              locked={editing}
              onPick={pick}
              onExtend={extend}
              onDrag={dragSelect}
              onDragEnd={(line) => setFocusLine({ line, keepView: true })}
            />
          </div>
        </div>

        {!file.reference && (
          <form
            className={styles.composer}
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
          >
            <label htmlFor={`${id}-text`} className={styles.composerLabel}>
              {editedFinding ? (
                <>
                  Editing <code>{label(file.path, editedFinding)}</code>
                </>
              ) : selection ? (
                <>
                  Finding for <code>{label(file.path, selection)}</code>
                </>
              ) : (
                "Select lines in the code (click, or drag across lines) to describe a finding"
              )}
            </label>
            <textarea
              id={`${id}-text`}
              ref={input}
              className={styles.textarea}
              rows={3}
              maxLength={MAX_DESCRIPTION}
              value={text}
              aria-describedby={`${id}-count`}
              onChange={(event) => {
                setOfferNext(false);
                setStatus("");
                patch(file.path, { text: event.target.value });
              }}
            />
            <div className={styles.composerFoot}>
              <span id={`${id}-count`} className={styles.counter}>
                {text.length} / {MAX_DESCRIPTION}
              </span>
              <div role="status" className={styles.status}>
                {status}
              </div>
              {offerNext && next && (
                <Button variant="ghost" onClick={() => open(at + 1)}>
                  Next file
                </Button>
              )}
              {draft.editingId && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    patch(file.path, NO_DRAFT);
                    input.current?.focus();
                  }}
                >
                  Cancel
                </Button>
              )}
              <Button type="submit" variant="secondary" disabled={!canSave}>
                Save
              </Button>
            </div>
          </form>
        )}

        <aside className={styles.side} aria-label={`Findings in ${file.path}`}>
          {inFile.length === 0 ? (
            <p className={styles.none}>No findings in this file yet.</p>
          ) : (
            <>
              {busy && (
                <p id={`${id}-hint`} className={styles.none}>
                  Save or cancel the description in progress to edit a finding.
                </p>
              )}
            <ul className={styles.findingList}>
              {inFile.map((finding, index) => (
                <li key={finding.id} className={styles.finding} style={toneVars(finding.tone)} data-finding={finding.id}>
                  <button type="button" className={styles.findingMain} onClick={() => show(finding)}>
                    <span className={styles.findingRange}>
                      {finding.orphan ? "No match" : rangeText(finding)}
                      {finding.end > file.lines.length && <Badge variant="outline" tone="danger">Out of range</Badge>}
                    </span>
                    <span className={styles.findingText}>{finding.text}</span>
                    {finding.orphan && <span className={styles.orphan}>Was at {rangeText(finding)}. Remove it or write it again.</span>}
                  </button>
                  <span className={styles.findingActions}>
                    <Button
                      variant="ghost"
                      aria-label={`Edit finding ${index + 1} at ${rangeText(finding)}`}
                      aria-disabled={busy}
                      aria-describedby={busy ? `${id}-hint` : undefined}
                      onClick={() => edit(finding)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      aria-label={`Remove finding ${index + 1} at ${rangeText(finding)}`}
                      onClick={() => remove(finding)}
                    >
                      Remove
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
