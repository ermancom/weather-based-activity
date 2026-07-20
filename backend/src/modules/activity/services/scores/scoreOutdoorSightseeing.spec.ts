import { describe, it, expect } from "vitest";
import { getScoreResult_OutdoorSightseeing } from "./scoreOutdoorSightseeing";
import { WeatherData } from "../../../../types/weather";

const base: WeatherData = {
  date: "2026-06-24",
  maxTemp: 22,   // ideal temp range [18, 26]
  minTemp: 15,
  precipitation: 0, // no rain → +30
  snowfall: 0,
  windspeedMax: 10,
  weatherCode: 1,
  uvIndex: 5,
};
// base score: 40 (base) + 30 (noRain) + 30 (idealTemp) = 100

describe("getScoreResult_OutdoorSightseeing", () => {
  describe("hard blockers — must return score 0", () => {
    it("returns 0 when precipitation exceeds 5mm", () => {
      const result = getScoreResult_OutdoorSightseeing({ ...base, precipitation: 6 });
      expect(result.score).toBe(0);
      expect(result.tier.code).toBe("UNRECOMMENDED");
    });

    it("does not block at exactly 5mm precipitation (5 is not > 5)", () => {
      const result = getScoreResult_OutdoorSightseeing({ ...base, precipitation: 5 });
      expect(result.score).toBeGreaterThan(0);
    });

    it("returns 0 when maxTemp exceeds 38°C", () => {
      const result = getScoreResult_OutdoorSightseeing({ ...base, maxTemp: 39 });
      expect(result.score).toBe(0);
      expect(result.tier.code).toBe("UNRECOMMENDED");
    });

    it("does not block at exactly 38°C (38 is not > 38)", () => {
      const result = getScoreResult_OutdoorSightseeing({ ...base, maxTemp: 38 });
      expect(result.score).toBeGreaterThan(0);
    });

    it("returns 0 when maxTemp is below 0°C", () => {
      const result = getScoreResult_OutdoorSightseeing({ ...base, maxTemp: -1 });
      expect(result.score).toBe(0);
      expect(result.tier.code).toBe("UNRECOMMENDED");
    });

    it("does not block at exactly 0°C (0 is not < 0)", () => {
      const result = getScoreResult_OutdoorSightseeing({ ...base, maxTemp: 0 });
      expect(result.score).toBeGreaterThan(0);
    });
  });

  describe("noRain bonus (+30) when precipitation === 0", () => {
    it("awards noRain bonus when precipitation is 0", () => {
      // 40 + 30 (noRain) + 30 (idealTemp) = 100
      const result = getScoreResult_OutdoorSightseeing({ ...base, precipitation: 0 });
      expect(result.score).toBe(100);
    });

    it("does not award noRain bonus when precipitation is 1mm", () => {
      // 40 + 0 + 30 (idealTemp) = 70
      const result = getScoreResult_OutdoorSightseeing({ ...base, precipitation: 1 });
      expect(result.score).toBe(70);
    });

    it("does not award noRain bonus at the max allowed precipitation (5mm)", () => {
      // 40 + 0 + 30 (idealTemp) = 70
      const result = getScoreResult_OutdoorSightseeing({ ...base, precipitation: 5 });
      expect(result.score).toBe(70);
    });
  });

  describe("idealTemp bonus (+30) in [18, 26]°C", () => {
    it("awards idealTemp bonus at the lower boundary 18°C", () => {
      // 40 + 30 (noRain) + 30 (idealTemp) = 100
      const result = getScoreResult_OutdoorSightseeing({ ...base, maxTemp: 18 });
      expect(result.score).toBe(100);
    });

    it("awards idealTemp bonus at the upper boundary 26°C", () => {
      const result = getScoreResult_OutdoorSightseeing({ ...base, maxTemp: 26 });
      expect(result.score).toBe(100);
    });

    it("awards idealTemp bonus at mid-range 22°C", () => {
      const result = getScoreResult_OutdoorSightseeing(base);
      expect(result.score).toBe(100);
    });
  });

  describe("acceptedTemp bonus (+15) in [10, 18) or (26, 35]°C", () => {
    it("awards acceptedTemp bonus at cool lower boundary 10°C", () => {
      // 40 + 30 (noRain) + 15 (acceptedTemp) = 85
      const result = getScoreResult_OutdoorSightseeing({ ...base, maxTemp: 10 });
      expect(result.score).toBe(85);
    });

    it("awards acceptedTemp bonus just below ideal range 17°C", () => {
      const result = getScoreResult_OutdoorSightseeing({ ...base, maxTemp: 17 });
      expect(result.score).toBe(85);
    });

    it("awards acceptedTemp bonus just above ideal range 27°C", () => {
      const result = getScoreResult_OutdoorSightseeing({ ...base, maxTemp: 27 });
      expect(result.score).toBe(85);
    });

    it("awards acceptedTemp bonus at warm upper boundary 35°C", () => {
      const result = getScoreResult_OutdoorSightseeing({ ...base, maxTemp: 35 });
      expect(result.score).toBe(85);
    });
  });

  describe("no temp bonus outside accepted ranges", () => {
    it("awards no temp bonus when maxTemp is in [0, 10) — e.g. 5°C", () => {
      // 40 + 30 (noRain) + 0 = 70
      const result = getScoreResult_OutdoorSightseeing({ ...base, maxTemp: 5 });
      expect(result.score).toBe(70);
    });

    it("awards no temp bonus when maxTemp is in (35, 38] — e.g. 37°C", () => {
      // 40 + 30 (noRain) + 0 = 70
      const result = getScoreResult_OutdoorSightseeing({ ...base, maxTemp: 37 });
      expect(result.score).toBe(70);
    });
  });

  describe("combined score scenarios", () => {
    it("scores 55 (INCONSISTENT) with some rain and accepted temp", () => {
      // 40 + 0 (rain present) + 15 (acceptedTemp at 14°C) = 55
      const result = getScoreResult_OutdoorSightseeing({ ...base, precipitation: 3, maxTemp: 14 });
      expect(result.score).toBe(55);
      expect(result.tier.code).toBe("INCONSISTENT");
    });

    it("scores 40 (RISKY) with some rain and no temp bonus", () => {
      // 40 + 0 (rain) + 0 (temp 5°C, no bonus) = 40
      const result = getScoreResult_OutdoorSightseeing({ ...base, precipitation: 3, maxTemp: 5 });
      expect(result.score).toBe(40);
      expect(result.tier.code).toBe("RISKY");
    });
  });

  describe("tier thresholds", () => {
    it("resolves score 100 to STRONGLY_RECOMMENDED", () => {
      const result = getScoreResult_OutdoorSightseeing(base);
      expect(result.score).toBe(100);
      expect(result.tier.code).toBe("STRONGLY_RECOMMENDED");
      expect(result.tier.color).toBe("green");
    });

    it("resolves score 85 to STRONGLY_RECOMMENDED (no rain + accepted temp)", () => {
      const result = getScoreResult_OutdoorSightseeing({ ...base, maxTemp: 30 });
      expect(result.score).toBe(85);
      expect(result.tier.code).toBe("STRONGLY_RECOMMENDED");
    });

    it("resolves score 70 to RECOMMENDED (no rain, no temp bonus)", () => {
      const result = getScoreResult_OutdoorSightseeing({ ...base, maxTemp: 5 });
      expect(result.score).toBe(70);
      expect(result.tier.code).toBe("RECOMMENDED");
    });

    it("resolves score 55 to INCONSISTENT", () => {
      const result = getScoreResult_OutdoorSightseeing({ ...base, precipitation: 3, maxTemp: 14 });
      expect(result.score).toBe(55);
      expect(result.tier.code).toBe("INCONSISTENT");
    });

    it("resolves score 40 to RISKY", () => {
      const result = getScoreResult_OutdoorSightseeing({ ...base, precipitation: 3, maxTemp: 5 });
      expect(result.score).toBe(40);
      expect(result.tier.code).toBe("RISKY");
    });

    it("resolves score 0 to UNRECOMMENDED", () => {
      const result = getScoreResult_OutdoorSightseeing({ ...base, maxTemp: 39 });
      expect(result.score).toBe(0);
      expect(result.tier.code).toBe("UNRECOMMENDED");
      expect(result.tier.color).toBe("red");
    });
  });

  describe("result shape", () => {
    it("passes date through to result unchanged", () => {
      const result = getScoreResult_OutdoorSightseeing(base);
      expect(result.date).toBe(base.date);
    });

    it("includes a non-empty summary string", () => {
      const result = getScoreResult_OutdoorSightseeing(base);
      expect(result.summary).toBeTruthy();
    });

    it("summary matches STRONGLY_RECOMMENDED text at perfect score", () => {
      const result = getScoreResult_OutdoorSightseeing(base);
      expect(result.summary).toContain("Exceptional");
    });

    it("summary matches UNRECOMMENDED text when blocked", () => {
      const result = getScoreResult_OutdoorSightseeing({ ...base, maxTemp: 39 });
      expect(result.summary).toContain("Severe");
    });
  });
});
