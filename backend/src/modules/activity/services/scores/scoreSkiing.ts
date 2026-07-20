import { RANK_TIERS, ScoreResult } from "../../../../types/scoreResult";
import { clamp } from "../../../../helpers/scoreHelper";
import { WeatherData } from "../../../../types/weather";

const SKIING_SUMMARIES: Record<string, string> = {
  STRONGLY_RECOMMENDED: "Outstanding ski conditions. Fresh snowfall, ideal temperatures, and clear skies make this a must-hit day on the slopes.",
  RECOMMENDED: "Good day for skiing. Snow coverage and temperatures are favorable — expect an enjoyable run with minor imperfections.",
  INCONSISTENT: "Mixed ski conditions. Some factors are in your favor but snow quality or weather may vary across the day — plan accordingly.",
  RISKY: "Marginal conditions for skiing. Limited snowfall, borderline temperatures, or weather concerns make this a risky outing.",
  UNRECOMMENDED: "Skiing is not viable today. Unsafe temperatures, dangerous weather, or absence of snow rule out the slopes.",
};

const SKIING_THRESHOLDS = {
  blockers: {
    maxViableTemp: 5, // °C — above this snow melts, skiing unsafe
    dangerousWeatherCodes: [45, 48, 95, 96, 99], // fog & storm codes
    minSnowfallAboveFreeze: 0, // snowfall must be > 0 when temp > 0°C
  },
  temp: {
    idealMin: -6, // °C — lower bound of ideal skiing temperature
    idealMax: 0, // °C — upper bound of ideal skiing temperature
  },
  snowfall: {
    excellentCm: 5, // cm — threshold for excellent fresh-snow bonus
  },
  clearSkyCodes: [0, 1], // WMO codes for clear / mainly clear sky
  scores: {
    base: 50,
    idealTemp: 20,
    excellentSnow: 20,
    adequateSnow: 10,
    clearSky: 10,
  },
};

const findScore_Skiing = (weatherData: WeatherData): number => {
  const { blockers, temp, snowfall, clearSkyCodes, scores } = SKIING_THRESHOLDS;

  const dangerousCodes = new Set<number>(blockers.dangerousWeatherCodes);

  if (weatherData.maxTemp > blockers.maxViableTemp) return 0;
  if (dangerousCodes.has(weatherData.weatherCode)) return 0;
  if (weatherData.snowfall === blockers.minSnowfallAboveFreeze && weatherData.maxTemp > 0) return 0;

  let score = scores.base;

  if (weatherData.maxTemp >= temp.idealMin && weatherData.maxTemp <= temp.idealMax) score += scores.idealTemp;

  if (weatherData.snowfall >= snowfall.excellentCm) score += scores.excellentSnow;
  else if (weatherData.snowfall > 0) score += scores.adequateSnow;

  if (clearSkyCodes.includes(weatherData.weatherCode as 0 | 1)) score += scores.clearSky;

  return clamp(score);
};

export const getScoreResult_Skiing = (weatherData: WeatherData): ScoreResult => {
  const score = findScore_Skiing(weatherData);
  const tier = RANK_TIERS.find((t) => score >= t.min && score <= t.max) ?? RANK_TIERS[RANK_TIERS.length - 1]!;

  return {
    score,
    tier,
    summary: SKIING_SUMMARIES[tier.code]!,
    date: weatherData.date,
  };
};
