import styles from "./ActivityCard.module.css";
import type { RankTierColor } from "../hooks/useActivityDashboard";

interface ActivityCardProps {
  label: string;
  score: number;
  statusLabel: string;
  color: RankTierColor;
  isSelected?: boolean;
}

export function ActivityCard({ label, score, statusLabel, color, isSelected = false }: ActivityCardProps) {
  return (
    <article className={`${styles.card} ${isSelected ? styles.cardSelected : ""}`}>
      <span className={styles.activityName}>{label}</span>

      <div className={styles.scoreRow}>
        <span className={styles.scoreValue}>{score}</span>
        <div className={styles.barTrack} role="progressbar" aria-valuenow={score} aria-valuemin={0} aria-valuemax={100}>
          <div
            className={styles.barFill}
            data-color={color}
            style={{ width: `${score}%` }}
          />
        </div>
      </div>

      <span className={styles.badge} data-color={color}>
        {statusLabel}
      </span>
    </article>
  );
}
