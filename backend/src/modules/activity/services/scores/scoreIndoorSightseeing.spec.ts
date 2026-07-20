import { describe, it, expect } from "vitest";
import { getScoreResult_IndoorSightseeing } from "./scoreIndoorSightseeing";
import { WeatherData } from "../../../../types/weather";

// Neutral base: temp outside bad/perfect ranges, no rain → base score 70
const base: WeatherData = {
  date: "2026-06-24",
  maxTemp: 15,      // not < 5, not > 30, not in [18, 25] → no modifier
  minTemp: 10,
  precipitation: 0,
  snowfall: 0,
  windspeedMax: 10,
  weatherCode: 1,
  uvIndex: 4,
};

describe("getScoreResult_IndoorSightseeing", () => {
  describe("bad weather bonus (+30) — score becomes 100", () => {
    describe("heavy rain trigger: precipitation > 2mm", () => {
      it("awards bad weather bonus when precipitation exceeds 2mm", () => {
        const result = getScoreResult_IndoorSightseeing({ ...base, precipitation: 3 });
        expect(result.score).toBe(100);
        expect(result.tier.code).toBe("STRONGLY_RECOMMENDED");
      });

      it("does not trigger bad weather at exactly 2mm (2 is not > 2)", () => {
        const result = getScoreResult_IndoorSightseeing({ ...base, precipitation: 2 });
        expect(result.score).toBe(70);
      });

      it("awards bad weather bonus at high precipitation (10mm)", () => {
        const result = getScoreResult_IndoorSightseeing({ ...base, precipitation: 10 });
        expect(result.score).toBe(100);
      });
    });

    describe("cold temp trigger: maxTemp < 5°C", () => {
      it("awards bad weather bonus when maxTemp is below 5°C", () => {
        const result = getScoreResult_IndoorSightseeing({ ...base, maxTemp: 4 });
        expect(result.score).toBe(100);
        expect(result.tier.code).toBe("STRONGLY_RECOMMENDED");
      });

      it("does not trigger bad weather at exactly 5°C (5 is not < 5)", () => {
        const result = getScoreResult_IndoorSightseeing({ ...base, maxTemp: 5 });
        expect(result.score).toBe(70);
      });

      it("awards bad weather bonus at freezing temp (0°C)", () => {
        const result = getScoreResult_IndoorSightseeing({ ...base, maxTemp: 0 });
        expect(result.score).toBe(100);
      });

      it("awards bad weather bonus at negative temp (-5°C)", () => {
        const result = getScoreResult_IndoorSightseeing({ ...base, maxTemp: -5 });
        expect(result.score).toBe(100);
      });
    });

    describe("excessive heat trigger: maxTemp > 30°C", () => {
      it("awards bad weather bonus when maxTemp exceeds 30°C", () => {
        const result = getScoreResult_IndoorSightseeing({ ...base, maxTemp: 31 });
        expect(result.score).toBe(100);
        expect(result.tier.code).toBe("STRONGLY_RECOMMENDED");
      });

      it("does not trigger bad weather at exactly 30°C (30 is not > 30)", () => {
        const result = getScoreResult_IndoorSightseeing({ ...base, maxTemp: 30 });
        expect(result.score).toBe(70);
      });

      it("awards bad weather bonus at extreme heat (40°C)", () => {
        const result = getScoreResult_IndoorSightseeing({ ...base, maxTemp: 40 });
        expect(result.score).toBe(100);
      });
    });
  });

  describe("perfect outdoor penalty (-20) — score becomes 50", () => {
    it("applies penalty when temp is in [18, 25] and precipitation is 0", () => {
      const result = getScoreResult_IndoorSightseeing({ ...base, maxTemp: 22 });
      expect(result.score).toBe(50);
      expect(result.tier.code).toBe("INCONSISTENT");
    });

    it("applies penalty at the lower boundary 18°C with no rain", () => {
      const result = getScoreResult_IndoorSightseeing({ ...base, maxTemp: 18 });
      expect(result.score).toBe(50);
    });

    it("applies penalty at the upper boundary 25°C with no rain", () => {
      const result = getScoreResult_IndoorSightseeing({ ...base, maxTemp: 25 });
      expect(result.score).toBe(50);
    });

    it("does not apply penalty when temp is in perfect range but it is raining (precipitation > 0)", () => {
      // precipitation = 1 → not perfect outdoor; also 1 is not > 2 → not bad weather → neutral 70
      const result = getScoreResult_IndoorSightseeing({ ...base, maxTemp: 22, precipitation: 1 });
      expect(result.score).toBe(70);
    });

    it("bad weather takes priority over perfect outdoor when both conditions overlap", () => {
      // maxTemp 22 (perfect outdoor range) + precipitation 3 (bad weather) → bad weather wins
      const result = getScoreResult_IndoorSightseeing({ ...base, maxTemp: 22, precipitation: 3 });
      expect(result.score).toBe(100);
    });
  });

  describe("neutral zone — score stays at 70", () => {
    it("returns base score 70 when weather is mild with no rain (temp in [5, 18))", () => {
      const result = getScoreResult_IndoorSightseeing({ ...base, maxTemp: 15 });
      expect(result.score).toBe(70);
      expect(result.tier.code).toBe("RECOMMENDED");
    });

    it("returns base score 70 when temp is in (25, 30] with no rain", () => {
      const result = getScoreResult_IndoorSightseeing({ ...base, maxTemp: 28 });
      expect(result.score).toBe(70);
    });

    it("returns base score 70 at exact boundary 5°C with no rain", () => {
      const result = getScoreResult_IndoorSightseeing({ ...base, maxTemp: 5 });
      expect(result.score).toBe(70);
    });

    it("returns base score 70 at exact boundary 30°C with no rain", () => {
      const result = getScoreResult_IndoorSightseeing({ ...base, maxTemp: 30 });
      expect(result.score).toBe(70);
    });
  });

  describe("tier thresholds", () => {
    it("resolves score 100 to STRONGLY_RECOMMENDED (bad weather)", () => {
      const result = getScoreResult_IndoorSightseeing({ ...base, precipitation: 5 });
      expect(result.score).toBe(100);
      expect(result.tier.code).toBe("STRONGLY_RECOMMENDED");
      expect(result.tier.color).toBe("green");
    });

    it("resolves score 70 to RECOMMENDED (neutral conditions)", () => {
      const result = getScoreResult_IndoorSightseeing(base);
      expect(result.score).toBe(70);
      expect(result.tier.code).toBe("RECOMMENDED");
    });

    it("resolves score 50 to INCONSISTENT (perfect outdoor weather)", () => {
      const result = getScoreResult_IndoorSightseeing({ ...base, maxTemp: 22 });
      expect(result.score).toBe(50);
      expect(result.tier.code).toBe("INCONSISTENT");
    });
  });

  describe("result shape", () => {
    it("passes date through to result unchanged", () => {
      const result = getScoreResult_IndoorSightseeing(base);
      expect(result.date).toBe(base.date);
    });

    it("includes a non-empty summary string", () => {
      const result = getScoreResult_IndoorSightseeing(base);
      expect(result.summary).toBeTruthy();
    });

    it("summary matches STRONGLY_RECOMMENDED text for bad weather", () => {
      const result = getScoreResult_IndoorSightseeing({ ...base, precipitation: 5 });
      expect(result.summary).toContain("Harsh conditions");
    });

    it("summary matches INCONSISTENT text for perfect outdoor weather", () => {
      const result = getScoreResult_IndoorSightseeing({ ...base, maxTemp: 22 });
      expect(result.summary).toContain("Mixed conditions");
    });
  });
});
