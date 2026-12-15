import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { Breadcrumb } from "@/design-system";
import { SITE_NAME } from "@/lib/seo";
import { tokenLines } from "@/lib/syntax";
import { ASSESSMENT, DIFFICULTIES, type Difficulty } from "./assessment";
import CodeReview from "./CodeReview";
import styles from "./codeReview.module.css";

const description =
  "Review the changed files from a pull request the way you would in an editor: select a line or a range, write what is wrong, and keep your findings next to the code.";

export const metadata: Metadata = {
  title: ASSESSMENT.title,
  description,
  alternates: { canonical: "/code-review-assessment/leave-desk" },
  openGraph: {
    type: "article",
    url: "/code-review-assessment/leave-desk",
    siteName: SITE_NAME,
    title: `${ASSESSMENT.title} · ${SITE_NAME}`,
    description,
  },
};

function files(difficulty: Difficulty) {
  return ASSESSMENT.files.map((file) => ({
    ...file,
    lines: tokenLines(
      readFileSync(join(process.cwd(), "src/content/code-review/leave-desk", difficulty, `${file.path}.txt`), "utf8").replace(/\n$/, ""),
    ),
  }));
}

function variants() {
  return Object.fromEntries(DIFFICULTIES.map(({ id }) => [id, files(id)])) as Record<Difficulty, ReturnType<typeof files>>;
}

export default function LeaveDeskPage() {
  return (
    <>
      <Breadcrumb section="Code review assessment" concept={ASSESSMENT.title} />

      <div className={styles.page}>
        <div className={styles.inner}>
          <CodeReview variants={variants()} />
        </div>
      </div>
    </>
  );
}
