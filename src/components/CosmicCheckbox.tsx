/*
  From Uiverse.io by Esca-Byte - https://uiverse.io/Esca-Byte/selfish-wasp-22
  MIT License, Copyright (c) Esca-Byte (Suman kumar)
*/
import type { CSSProperties } from "react";
import styles from "./CosmicCheckbox.module.css";

// angle, distance, colour, delay
const particles = [
  ["-45deg", "22px", "#f0abfc", "0s"],
  ["-90deg", "26px", "#c084fc", "0.05s"],
  ["0deg", "20px", "#e879f9", "0.08s"],
  ["45deg", "24px", "#d946ef", "0.03s"],
  ["135deg", "18px", "#a78bfa", "0.1s"],
  ["-135deg", "23px", "#818cf8", "0.06s"],
];
const durations = [0.65, 0.6, 0.55, 0.7, 0.5, 0.65];
const rings = [0, 0.12, 0.24];
// delay, duration
const sparks = [[0.05, 0.5], [0.08, 0.45], [0.03, 0.5], [0.1, 0.55], [0.06, 0.5], [0.09, 0.45], [0.04, 0.5], [0.07, 0.55]];

type Props = { checked: boolean; disabled?: boolean; onChange: () => void; label: string };

export default function CosmicCheckbox({ checked, disabled, onChange, label }: Props) {
  return (
    <label className={styles.cosmic}>
      <input
        type="checkbox"
        className={styles.input}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        aria-label={label}
      />
      <span className={styles.container}>
        <span className={styles.box}>
          <span className={styles.bg} />
          <svg className={styles.checkmark} viewBox="0 0 24 24" fill="none">
            <path d="M4 12.5L9.5 18L20 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>

          {particles.map(([angle, dist, color, delay], i) => (
            <span
              key={`p${i}`}
              className={styles.particle}
              style={{ "--angle": angle, "--dist": dist, "--clr": color, animationDelay: delay, animationDuration: `${durations[i]}s` } as CSSProperties}
            />
          ))}
          {rings.map((delay) => (
            <span key={`r${delay}`} className={styles.ring} style={{ animationDelay: `${delay}s` }} />
          ))}
          {sparks.map(([delay, duration], i) => (
            <span
              key={`s${i}`}
              className={styles.spark}
              style={{ "--rot": `${i * 45}deg`, animationDelay: `${delay}s`, animationDuration: `${duration}s` } as CSSProperties}
            />
          ))}
        </span>
      </span>
    </label>
  );
}