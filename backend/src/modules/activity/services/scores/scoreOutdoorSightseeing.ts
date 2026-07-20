import { RANK_TIERS, ScoreResult } from "../../../../types/scoreResult";
import { clamp } from "../../../../helpers/scoreHelper";
import { WeatherData } from "../../../../types/weather";

const OUTDOOR_SIGHTSEEING_SUMMARIES: Record<string, string> = {
  STRONGLY_RECOMMENDED:
    "Exceptional conditions for outdoor exploration. Clear skies, comfortable temperatures, and no rain — a perfect day to be outside.",
  RECOMMENDED: "Good conditions for outdoor sightseeing. Weather is pleasant enough to enjoy open-air attractions and walking tours comfortably.",
  INCONSISTENT:
    "Moderate conditions. Outdoor sightseeing is possible but some weather factors may reduce comfort — light layers or an umbrella advised.",
  RISKY: "Unfavorable conditions ahead. Rain, extreme heat, or cold may disrupt outdoor plans. Proceed with caution and check the forecast.",
  UNRECOMMENDED: "Severe weather conditions make outdoor sightseeing inadvisable today. Consider indoor alternatives for a safer experience.",
};

const OUTDOOR_SIGHTSEEING_THRESHOLDS = {
  blockers: {
    maxPrecipitation: 5, // mm — heavy rain makes outdoor walking unpleasant
    maxViableTemp: 38, // °C — extreme heat is dangerous outdoors
    minViableTemp: 0, // °C — freezing conditions deter outdoor visitors
  },
  temp: {
    idealMin: 18, // °C — lower bound of comfortable walking temperature
    idealMax: 26, // °C — upper bound of comfortable walking temperature
    acceptedWarmMax: 35, // °C — upper bound of tolerable-but-hot range
    acceptedCoolMin: 10, // °C — lower bound of cool-but-walkable range
  },
  scores: {
    base: 40,
    noRain: 30,
    idealTemp: 30,
    acceptedTemp: 15,
  },
};

const findScore_OutdoorSightseeing = (weatherData: WeatherData): number => {
  const { blockers, temp, scores } = OUTDOOR_SIGHTSEEING_THRESHOLDS;

  if (weatherData.precipitation > blockers.maxPrecipitation) return 0;
  if (weatherData.maxTemp > blockers.maxViableTemp) return 0;
  if (weatherData.maxTemp < blockers.minViableTemp) return 0;

  let score = scores.base;

  if (weatherData.precipitation === 0) score += scores.noRain;

  if (weatherData.maxTemp >= temp.idealMin && weatherData.maxTemp <= temp.idealMax) {
    score += scores.idealTemp;
  } else if (
    (weatherData.maxTemp >= temp.acceptedCoolMin && weatherData.maxTemp < temp.idealMin) ||
    (weatherData.maxTemp > temp.idealMax && weatherData.maxTemp <= temp.acceptedWarmMax)
  ) {
    score += scores.acceptedTemp;
  }

  return clamp(score);
};

export const getScoreResult_OutdoorSightseeing = (weatherData: WeatherData): ScoreResult => {
  const score = findScore_OutdoorSightseeing(weatherData);
  const tier = RANK_TIERS.find((t) => score >= t.min && score <= t.max) ?? RANK_TIERS[RANK_TIERS.length - 1]!;

  return {
    score,
    tier,
    summary: OUTDOOR_SIGHTSEEING_SUMMARIES[tier.code]!,
    date: weatherData.date,
  };
};
