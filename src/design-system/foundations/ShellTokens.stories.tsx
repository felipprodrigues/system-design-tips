import type { Meta, StoryObj } from "@storybook/react-vite";
import { TOKENS, readToken } from "./tokens";
import { SpecLabel } from "./SpecLabel";
import styles from "./Foundations.module.css";

const SHELL = ["--sd-page-wide", "--sd-chrome-h", "--sd-z-header", "--sd-z-skip", "--sd-accent-text"];
const SURFACES = ["--sd-bg", "--sd-surface", "--sd-surface2"];

function ShellTokens() {
  return (
    <div className={styles.page}>
      <section>
        <h2 className={styles.groupTitle}>Shell tokens</h2>
        <div className={styles.rows}>
          {TOKENS.filter((token) => SHELL.includes(token.name)).map((token) => (
            <SpecLabel key={token.name} title={`${token.name}: ${readToken(token.name)}`} detail={token.usage} />
          ))}
        </div>
      </section>

      <section>
        <h2 className={styles.groupTitle}>--sd-accent-text on each surface (text only, never a fill)</h2>
        <div className={styles.rows}>
          {SURFACES.map((surface) => (
            <div key={surface} className={styles.layer} style={{ background: `var(${surface})` }}>
              <span className={styles.value} style={{ color: "var(--sd-accent-text)" }}>
                {surface} · Accent text sample
              </span>
            </div>
          ))}
          <div className={styles.layer} style={{ background: "var(--sd-surface)" }}>
            <div className={styles.layer} style={{ background: "var(--sd-accent-wash)" }}>
              <span className={styles.value} style={{ color: "var(--sd-accent-text)" }}>
                --sd-accent-wash over --sd-surface · Accent text sample
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

const meta = {
  title: "Design System/Foundations/Shell Tokens",
  component: ShellTokens,
} satisfies Meta<typeof ShellTokens>;

export default meta;

export const Overview: StoryObj<typeof meta> = {};
