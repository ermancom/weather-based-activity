import { RANK_TIERS, ScoreResult } from "../../../../types/scoreResult";
import { clamp } from "../../../../helpers/scoreHelper";
import { WeatherData } from "../../../../types/weather";

const SURFING_SUMMARIES: Record<string, string> = {
  STRONGLY_RECOMMENDED:
    "Prime surfing conditions. Wind and waves are in the ideal range — experienced and beginner surfers alike will have a great session.",
  RECOMMENDED: "Good day to hit the waves. Conditions are favorable with decent wind and rideable surf — worth paddling out.",
  INCONSISTENT: "Surfable but inconsistent. Wind or wave conditions are not ideal; experienced surfers can manage but beginners should be cautious.",
  RISKY: "Challenging conditions. Light wind or marginal temperatures reduce surf quality — only confident surfers should consider going out.",
  UNRECOMMENDED:
    "Surfing is not recommended today. Dangerous wind speeds, freezing temperatures, or flat waves make the session unsafe or pointless.",
};

const SURFING_THRESHOLDS = {
  blockers: {
    minViableTemp: 5, // °C — below this it's too freezing to surf
    maxSafeWindSpeed: 50, // km/h — above this wind becomes dangerous
    minViableWaveHeight: 0.5, // m — waves shorter than this offer no surf value
  },
  wind: {
    idealMin: 15, // km/h — lower bound of ideal wind range
    idealMax: 30, // km/h — upper bound of ideal wind range
    acceptedMax: 50, // km/h — upper bound of rough-but-rideable range
  },
  scores: {
    base: 30,
    idealWind: 50,
    acceptableWind: 30,
    lightWind: 10,
  },
};

const findScore_Surfing = (weatherData: WeatherData): number => {
  const { blockers, wind, scores } = SURFING_THRESHOLDS;

  if (weatherData.maxTemp < blockers.minViableTemp) return 0;
  if (weatherData.windspeedMax > blockers.maxSafeWindSpeed) return 0;

  let score = scores.base;

  if (weatherData.windspeedMax >= wind.idealMin && weatherData.windspeedMax <= wind.idealMax) score += scores.idealWind;
  else if (weatherData.windspeedMax > wind.idealMax && weatherData.windspeedMax <= wind.acceptedMax) score += scores.acceptableWind;
  else if (weatherData.windspeedMax >= 0 && weatherData.windspeedMax < wind.idealMin) score += scores.lightWind;

  return clamp(score);
};

export const getScoreResult_Surfing = (weatherData: WeatherData): ScoreResult => {
  const score = findScore_Surfing(weatherData);
  const tier = RANK_TIERS.find((t) => score >= t.min && score <= t.max) ?? RANK_TIERS[RANK_TIERS.length - 1]!;

  return {
    score,
    tier,
    summary: SURFING_SUMMARIES[tier.code]!,
    date: weatherData.date,
  };
};
