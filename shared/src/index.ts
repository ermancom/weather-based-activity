export type RankTierCode =
  | "STRONGLY_RECOMMENDED"
  | "RECOMMENDED"
  | "INCONSISTENT"
  | "RISKY"
  | "UNRECOMMENDED";

export type RankTierColor = "green" | "lightgreen" | "yellow" | "orange" | "red";

export type RankTierLabel =
  | "Strongly Recommended"
  | "Recommended"
  | "Inconsistent"
  | "Risky"
  | "Unrecommended";

export interface RankTier {
  min: number;
  max: number;
  code: RankTierCode;
  color: RankTierColor;
  label: RankTierLabel;
}

export const RANK_TIERS: RankTier[] = [
  { min: 81, max: 100, code: "STRONGLY_RECOMMENDED", label: "Strongly Recommended", color: "green" },
  { min: 61, max: 80, code: "RECOMMENDED", label: "Recommended", color: "lightgreen" },
  { min: 41, max: 60, code: "INCONSISTENT", label: "Inconsistent", color: "yellow" },
  { min: 21, max: 40, code: "RISKY", label: "Risky", color: "orange" },
  { min: 0, max: 20, code: "UNRECOMMENDED", label: "Unrecommended", color: "red" },
];

export interface ScoreResult {
  score: number;
  tier: RankTier;
  summary: string;
  date: string;
}

export interface ActivitiesScoreResult {
  date: string;
  skiing: ScoreResult;
  surfing: ScoreResult;
  outdoorSightseeing: ScoreResult;
  indoorSightseeing: ScoreResult;
}

export interface CityForecast {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  activityScoreResults: ActivitiesScoreResult[];
}
