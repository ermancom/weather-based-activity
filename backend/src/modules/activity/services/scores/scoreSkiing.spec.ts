import { describe, it, expect } from "vitest";
import { getScoreResult_Skiing } from "./scoreSkiing";
import { WeatherData } from "../../../../types/weather";

const base: WeatherData = {
  date: "2026-06-24",
  maxTemp: -3,   // ideal temp range [-6, 0]
  minTemp: -8,
  precipitation: 0,
  snowfall: 10,  // excellent snow (>= 5 cm)
  windspeedMax: 10,
  weatherCode: 0, // clear sky → clearSky bonus
  uvIndex: 2,
};
// base score: 50 (base) + 20 (idealTemp) + 20 (excellentSnow) + 10 (clearSky) = 100

describe("getScoreResult_Skiing", () => {
  describe("hard blockers — must return score 0", () => {
    it("returns 0 when maxTemp exceeds 5°C", () => {
      const result = getScoreResult_Skiing({ ...base, maxTemp: 6 });
      expect(result.score).toBe(0);
      expect(result.tier.code).toBe("UNRECOMMENDED");
    });

    it("does not block at exactly 5°C (5 is not > 5)", () => {
      const result = getScoreResult_Skiing({ ...base, maxTemp: 5 });
      expect(result.score).toBeGreaterThan(0);
    });

    it("returns 0 for fog weather code 45", () => {
      const result = getScoreResult_Skiing({ ...base, weatherCode: 45 });
      expect(result.score).toBe(0);
    });

    it("returns 0 for fog weather code 48", () => {
      const result = getScoreResult_Skiing({ ...base, weatherCode: 48 });
      expect(result.score).toBe(0);
    });

    it("returns 0 for storm weather code 95", () => {
      const result = getScoreResult_Skiing({ ...base, weatherCode: 95 });
      expect(result.score).toBe(0);
    });

    it("returns 0 for storm weather code 96", () => {
      const result = getScoreResult_Skiing({ ...base, weatherCode: 96 });
      expect(result.score).toBe(0);
    });

    it("returns 0 for storm weather code 99", () => {
      const result = getScoreResult_Skiing({ ...base, weatherCode: 99 });
      expect(result.score).toBe(0);
    });

    it("returns 0 when snowfall is 0 and maxTemp is above 0°C", () => {
      const result = getScoreResult_Skiing({ ...base, snowfall: 0, maxTemp: 1 });
      expect(result.score).toBe(0);
    });

    it("does not block when snowfall is 0 and maxTemp is exactly 0°C (0 is not > 0)", () => {
      const result = getScoreResult_Skiing({ ...base, snowfall: 0, maxTemp: 0 });
      expect(result.score).toBeGreaterThan(0);
    });
  });

  describe("temperature bonus — idealTemp (+20) in [-6, 0]", () => {
    it("awards idealTemp bonus at lower boundary -6°C", () => {
      // 50 + 20 (idealTemp) + 20 (excellentSnow) + 10 (clearSky) = 100
      const result = getScoreResult_Skiing({ ...base, maxTemp: -6 });
      expect(result.score).toBe(100);
    });

    it("awards idealTemp bonus at upper boundary 0°C", () => {
      const result = getScoreResult_Skiing({ ...base, maxTemp: 0 });
      expect(result.score).toBe(100);
    });

    it("does not award idealTemp bonus below -6°C", () => {
      // 50 + 0 + 20 (excellentSnow) + 10 (clearSky) = 80
      const result = getScoreResult_Skiing({ ...base, maxTemp: -7 });
      expect(result.score).toBe(80);
    });

    it("does not award idealTemp bonus above 0°C (e.g. 3°C)", () => {
      // 50 + 0 + 20 (excellentSnow) + 10 (clearSky) = 80
      const result = getScoreResult_Skiing({ ...base, maxTemp: 3 });
      expect(result.score).toBe(80);
    });
  });

  describe("snow bonus — excellentSnow (+20) >= 5cm, adequateSnow (+10) 0 < snow < 5cm", () => {
    it("awards excellentSnow bonus at the threshold of 5cm", () => {
      // 50 + 20 (idealTemp) + 20 (excellentSnow) + 10 (clearSky) = 100
      const result = getScoreResult_Skiing({ ...base, snowfall: 5 });
      expect(result.score).toBe(100);
    });

    it("awards adequateSnow bonus for snowfall between 0 and 5cm (e.g. 3cm)", () => {
      // 50 + 20 (idealTemp) + 10 (adequateSnow) + 10 (clearSky) = 90
      const result = getScoreResult_Skiing({ ...base, snowfall: 3 });
      expect(result.score).toBe(90);
    });

    it("awards adequateSnow bonus for snowfall of 1cm", () => {
      const result = getScoreResult_Skiing({ ...base, snowfall: 1 });
      expect(result.score).toBe(90);
    });

    it("awards no snow bonus when snowfall is 0 and maxTemp <= 0°C", () => {
      // 50 + 20 (idealTemp) + 0 + 10 (clearSky) = 80
      const result = getScoreResult_Skiing({ ...base, snowfall: 0, maxTemp: 0 });
      expect(result.score).toBe(80);
    });
  });

  describe("clear sky bonus — clearSky (+10) for weather codes 0 and 1", () => {
    it("awards clearSky bonus for code 0 (clear sky)", () => {
      // base already uses code 0 → score 100
      const result = getScoreResult_Skiing({ ...base, weatherCode: 0 });
      expect(result.score).toBe(100);
    });

    it("awards clearSky bonus for code 1 (mainly clear)", () => {
      const result = getScoreResult_Skiing({ ...base, weatherCode: 1 });
      expect(result.score).toBe(100);
    });

    it("does not award clearSky bonus for code 2 (partly cloudy)", () => {
      // 50 + 20 (idealTemp) + 20 (excellentSnow) + 0 = 90
      const result = getScoreResult_Skiing({ ...base, weatherCode: 2 });
      expect(result.score).toBe(90);
    });

    it("does not award clearSky bonus for code 3 (overcast)", () => {
      const result = getScoreResult_Skiing({ ...base, weatherCode: 3 });
      expect(result.score).toBe(90);
    });
  });

  describe("tier thresholds", () => {
    it("resolves score 100 to STRONGLY_RECOMMENDED tier", () => {
      const result = getScoreResult_Skiing(base);
      expect(result.score).toBe(100);
      expect(result.tier.code).toBe("STRONGLY_RECOMMENDED");
      expect(result.tier.color).toBe("green");
    });

    it("resolves score 80 to RECOMMENDED tier", () => {
      // no idealTemp, excellent snow, clear sky: 50 + 20 + 10 = 80
      const result = getScoreResult_Skiing({ ...base, maxTemp: -7 });
      expect(result.score).toBe(80);
      expect(result.tier.code).toBe("RECOMMENDED");
    });

    it("resolves score 50 to INCONSISTENT tier", () => {
      // base only, no bonuses: maxTemp outside ideal, no snow bonus (snowfall=0, maxTemp<=0), no clear sky
      const result = getScoreResult_Skiing({ ...base, maxTemp: -7, snowfall: 0, weatherCode: 3 });
      expect(result.score).toBe(50);
      expect(result.tier.code).toBe("INCONSISTENT");
    });

    it("resolves score 0 to UNRECOMMENDED tier", () => {
      const result = getScoreResult_Skiing({ ...base, maxTemp: 6 });
      expect(result.score).toBe(0);
      expect(result.tier.code).toBe("UNRECOMMENDED");
      expect(result.tier.color).toBe("red");
    });
  });

  describe("result shape", () => {
    it("passes date through to result unchanged", () => {
      const result = getScoreResult_Skiing(base);
      expect(result.date).toBe(base.date);
    });

    it("includes a non-empty summary string", () => {
      const result = getScoreResult_Skiing(base);
      expect(result.summary).toBeTruthy();
    });

    it("summary matches UNRECOMMENDED tier text when blocked", () => {
      const result = getScoreResult_Skiing({ ...base, maxTemp: 6 });
      expect(result.summary).toContain("not viable");
    });

    it("summary matches STRONGLY_RECOMMENDED tier text at max score", () => {
      const result = getScoreResult_Skiing(base);
      expect(result.summary).toContain("Outstanding");
    });
  });
});
