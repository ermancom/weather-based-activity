import { RANK_TIERS, ScoreResult } from "../../../../types/scoreResult";

import { clamp } from "../../../../helpers/scoreHelper";
import { WeatherData } from "../../../../types/weather";

const INDOOR_SIGHTSEEING_SUMMARIES: Record<string, string> = {
  STRONGLY_RECOMMENDED: "Perfect day to explore indoors. Harsh conditions outside make museums, galleries, and cultural venues the ideal escape.",
  RECOMMENDED:
    "A good day for indoor sightseeing. The weather outside is uninviting enough that indoor attractions offer a comfortable and rewarding alternative.",
  INCONSISTENT: "Mixed conditions. Indoor sightseeing is a solid option, though the weather outside is not a strong push in either direction.",
  RISKY: "Outdoor weather is reasonably pleasant, which may pull visitors outside. Indoor venues are still enjoyable but expect lighter crowds.",
  UNRECOMMENDED: "Ideal outdoor weather makes indoor sightseeing a hard sell today. Most visitors will prefer being outside.",
};

const INDOOR_SIGHTSEEING_THRESHOLDS = {
  badWeather: {
    minRainfall: 2, // mm — rain drives people indoors
    maxColdTemp: 5, // °C — freezing temps drive people indoors
    minHotTemp: 30, // °C — excessive heat drives people indoors
  },
  perfectOutdoor: {
    minTemp: 18, // °C — lower bound of perfect outdoor weather
    maxTemp: 25, // °C — upper bound of perfect outdoor weather
  },
  scores: {
    base: 70,
    badWeatherBonus: 30, // people prefer indoor when outside is unpleasant
    perfectOutdoorPenalty: -20, // people prefer outside when weather is perfect
  },
} as const;

const findScore_IndoorSightseeing = (weatherData: WeatherData): number => {
  const { badWeather, perfectOutdoor, scores } = INDOOR_SIGHTSEEING_THRESHOLDS;

  let score = scores.base;

  const isBadWeather =
    weatherData.precipitation > badWeather.minRainfall || weatherData.maxTemp < badWeather.maxColdTemp || weatherData.maxTemp > badWeather.minHotTemp;

  const isPerfectOutdoor =
    weatherData.maxTemp >= perfectOutdoor.minTemp && weatherData.maxTemp <= perfectOutdoor.maxTemp && weatherData.precipitation === 0;

  if (isBadWeather) score += scores.badWeatherBonus;
  else if (isPerfectOutdoor) score += scores.perfectOutdoorPenalty;

  return clamp(score);
};

export const getScoreResult_IndoorSightseeing = (weatherData: WeatherData): ScoreResult => {
  const score = findScore_IndoorSightseeing(weatherData);
  const tier = RANK_TIERS.find((t) => score >= t.min && score <= t.max) ?? RANK_TIERS[RANK_TIERS.length - 1]!;

  return {
    score,
    tier,
    summary: INDOOR_SIGHTSEEING_SUMMARIES[tier.code]!,
    date: weatherData.date,
  };
};
