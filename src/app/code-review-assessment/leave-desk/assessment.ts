export const DIFFICULTIES = [
  { id: "beginner", label: "Beginner" },
  { id: "mid", label: "Mid-level" },
  { id: "senior", label: "Senior" },
] as const;

export type Difficulty = (typeof DIFFICULTIES)[number]["id"];

export const ASSESSMENT = {
  id: "leave-desk",
  title: "LeaveDesk: PR #71",
  branch: "feature/approvals-calendar → main",
  why: [
    "Approving leave in Slack threads is a mess. Nobody knows what's been approved.",
    "People ask me to cancel requests for them because the app can't do it.",
    "I want to see who's out before I plan a sprint.",
    "The form doesn't tell you how many days you're about to use.",
  ],
  changes: [
    "Approve / reject from the Team requests page. Approving deducts the days from the person's balance. Rejecting asks for a short reason, which the requester sees on their list.",
    "Cancel your own pending or approved requests. Cancelling an approved request gives the days back.",
    "Working-days preview in the request form, so people see how many days they're using before they submit. The server uses the same number, so what you see is what gets requested.",
    "Team calendar (/calendar) with a month picker, showing approved time off. Backed by a small GET /api/calendar?month=YYYY-MM endpoint so it can also feed the office TV dashboard later.",
    "lib/db.ts: listApprovedInMonth, and requests can store a rejectionReason.",
  ],
  checklist: ["npm run typecheck", "npm test", "Tested locally in Chrome"],
  files: [
    { path: "app/manager/actions.ts" },
    { path: "app/requests/actions.ts" },
    { path: "app/requests/page.tsx" },
    { path: "app/requests/request-form.tsx" },
    { path: "app/manager/queue.tsx" },
    { path: "app/api/calendar/route.ts" },
    { path: "app/calendar/calendar.tsx" },
    { path: "app/calendar/page.tsx" },
    { path: "lib/db.ts", reference: true },
  ] as { path: string; reference?: true }[],
};
