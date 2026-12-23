import { Box, Layers, Scale, ShieldCheck, type LucideIcon } from "lucide-react";
import styles from "./Overview.module.css";

const chips: { label: string; Icon: LucideIcon; className: string }[] = [
  { label: "Scale", Icon: Layers, className: styles.chipScale },
  { label: "Reliability", Icon: ShieldCheck, className: styles.chipReliability },
  { label: "Design", Icon: Box, className: styles.chipDesign },
  { label: "Trade-offs", Icon: Scale, className: styles.chipTradeoffs },
];

const layer = "M200 0 L340 60 L200 120 L60 60 Z";

export default function OverviewIllustration() {
  return (
    <div className={styles.art} aria-hidden="true">
      <svg viewBox="0 0 560 340" className={styles.artSvg} focusable="false">
        <g className={styles.links} fill="none" strokeDasharray="3 5" strokeLinecap="round">
          <path d="M165 62 C200 60 215 80 240 88" />
          <path d="M390 100 C430 100 440 85 470 82" />
          <path d="M150 212 C180 210 190 190 215 175" />
          <path d="M365 190 C410 200 430 230 470 238" />
        </g>
        <defs>
          <path id="layer" d={layer} />
        </defs>
        <g transform="translate(80 50)">
          <use href="#layer" className={styles.layerBottom} transform="translate(0 70)" />
          <use href="#layer" className={styles.layerMid} transform="translate(0 35)" />
          <use href="#layer" className={styles.layerTop} />
        </g>
        <g
          className={styles.glyph}
          transform="translate(280 110)"
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M-34 -14 L-52 0 L-34 14" />
          <path d="M34 -14 L52 0 L34 14" />
          <path d="M6 -22 L-6 22" />
        </g>
      </svg>
      {chips.map(({ label, Icon, className }) => (
        <span key={label} className={`${styles.chip} ${className}`}>
          <Icon size={18} className={styles.chipIcon} />
          {label}
        </span>
      ))}
    </div>
  );
}
