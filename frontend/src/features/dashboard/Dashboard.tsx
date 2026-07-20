import { useState } from "react";
import styles from "./Dashboard.module.css";
import { useActivityDashboard } from "./hooks/useActivityDashboard";
import { ActivityCard } from "./components/ActivityCard";
import type { ActivitiesScoreResult } from "./hooks/useActivityDashboard";

const ACTIVITY_KEYS: Array<{
  key: keyof Omit<ActivitiesScoreResult, "date">;
  label: string;
}> = [
  { key: "skiing", label: "Skiing" },
  { key: "surfing", label: "Surfing" },
  { key: "outdoorSightseeing", label: "Outdoor Sightseeing" },
  { key: "indoorSightseeing", label: "Indoor Sightseeing" },
];

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

interface DayAccordionProps {
  day: ActivitiesScoreResult;
  isOpen: boolean;
  onToggle: () => void;
}

function DayAccordion({ day, isOpen, onToggle }: DayAccordionProps) {
  const [selectedActivity, setSelectedActivity] = useState<
    keyof Omit<ActivitiesScoreResult, "date"> | null
  >(null);

  const handleActivityClick = (key: keyof Omit<ActivitiesScoreResult, "date">) => {
    setSelectedActivity((prev) => (prev === key ? null : key));
  };

  const activeSummary = selectedActivity ? day[selectedActivity].summary : null;
  const activeLabel = selectedActivity
    ? ACTIVITY_KEYS.find((a) => a.key === selectedActivity)?.label
    : null;

  return (
    <div className={styles.accordionItem}>
      <button
        className={styles.accordionTrigger}
        onClick={onToggle}
        aria-expanded={isOpen}
      >
        <span className={styles.accordionDate}>{formatDate(day.date)}</span>
        <span className={styles.accordionMeta}>
          <span
            className={`${styles.accordionChevron} ${isOpen ? styles.open : ""}`}
            aria-hidden="true"
          >
            ▼
          </span>
        </span>
      </button>

      {isOpen && (
        <div className={styles.accordionBody}>
          <div className={styles.activityGrid}>
            {ACTIVITY_KEYS.map(({ key, label }) => {
              const activity = day[key];
              return (
                <div
                  key={key}
                  onClick={() => handleActivityClick(key)}
                  style={{ cursor: "pointer" }}
                >
                  <ActivityCard
                    label={label}
                    score={activity.score}
                    statusLabel={activity.tier.label}
                    color={activity.tier.color}
                    isSelected={selectedActivity === key}
                  />
                </div>
              );
            })}
          </div>

          {activeSummary && (
            <div className={styles.summaryPanel} role="region" aria-label={`${activeLabel} summary`}>
              <div className={styles.summaryLabel}>{activeLabel} — Summary</div>
              <p className={styles.summaryText}>{activeSummary}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function Dashboard() {
  const { searchTerm, setSearchTerm, handleSearchSubmit, loading, error, forecast } =
    useActivityDashboard();

  const [openDay, setOpenDay] = useState<string | null>(null);

  const toggleDay = (date: string) => {
    setOpenDay((prev) => (prev === date ? null : date));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleSearchSubmit();
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Weather Activity Planner</h1>
        <p className={styles.subtitle}>Find the best activities for any city over the next 7 days</p>
      </header>

      <div className={styles.searchForm} role="search">
        <input
          className={styles.searchInput}
          type="text"
          placeholder="Enter a city name…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyDown={onKeyDown}
          aria-label="City name"
        />
        <button
          className={styles.searchButton}
          onClick={handleSearchSubmit}
          disabled={loading || searchTerm.trim() === ""}
        >
          {loading ? "Searching…" : "Search"}
        </button>
      </div>

      {loading && (
        <div className={styles.statusContainer}>
          <div className={styles.spinner} role="status" aria-label="Loading forecast" />
        </div>
      )}

      {!loading && error && (
        <div className={styles.statusContainer}>
          <div className={styles.errorBox} role="alert">{error}</div>
        </div>
      )}

      {!loading && !error && !forecast && (
        <div className={styles.statusContainer}>
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon} aria-hidden="true">🌍</div>
            <p>Search for a city to see activity recommendations</p>
          </div>
        </div>
      )}

      {!loading && !error && forecast && (
        <section aria-label="Forecast results">
          <div className={styles.resultsHeader}>
            <p className={styles.locationLabel}>Showing results for</p>
            <h2 className={styles.locationName}>
              {forecast.city}, {forecast.country}
            </h2>
          </div>

          <div className={styles.accordionList}>
            {forecast.activityScoreResults.map((day) => (
              <DayAccordion
                key={day.date}
                day={day}
                isOpen={openDay === day.date}
                onToggle={() => toggleDay(day.date)}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
