import { describe, it, expect } from "vitest";
import { getScoreResult_Surfing } from "./scoreSurfing";
import { WeatherData } from "../../../../types/weather";

const base: WeatherData = {
  date: "2026-06-24",
  maxTemp: 20,
  minTemp: 15,
  precipitation: 0,
  snowfall: 0,
  windspeedMax: 22, // ideal wind range
  weatherCode: 0,
  uvIndex: 5,
};

describe("getScoreResult_Surfing", () => {
  describe("hard blockers — must return score 0", () => {
    it("returns 0 when maxTemp is below 5°C", () => {
      const result = getScoreResult_Surfing({ ...base, maxTemp: 4 });
      expect(result.score).toBe(0);
      expect(result.tier.code).toBe("UNRECOMMENDED");
    });

    it("does not block at exactly 5°C (boundary is not a blocker)", () => {
      const result = getScoreResult_Surfing({ ...base, maxTemp: 5 });
      expect(result.score).toBeGreaterThan(0);
    });

    it("returns 0 when windspeedMax exceeds 50 km/h", () => {
      const result = getScoreResult_Surfing({ ...base, windspeedMax: 51 });
      expect(result.score).toBe(0);
      expect(result.tier.code).toBe("UNRECOMMENDED");
    });

    it("does not block at exactly 50 km/h (boundary is not a blocker)", () => {
      const result = getScoreResult_Surfing({ ...base, windspeedMax: 50 });
      expect(result.score).toBeGreaterThan(0);
    });
  });

  describe("ideal wind [15, 30] km/h — base 30 + idealWind 50 = 80", () => {
    it("scores 80 (RECOMMENDED) at mid-range ideal wind (22 km/h)", () => {
      const result = getScoreResult_Surfing({ ...base, windspeedMax: 22 });
      expect(result.score).toBe(80);
      expect(result.tier.code).toBe("RECOMMENDED");
    });

    it("scores 80 at the lower boundary of ideal wind (15 km/h)", () => {
      const result = getScoreResult_Surfing({ ...base, windspeedMax: 15 });
      expect(result.score).toBe(80);
    });

    it("scores 80 at the upper boundary of ideal wind (30 km/h)", () => {
      const result = getScoreResult_Surfing({ ...base, windspeedMax: 30 });
      expect(result.score).toBe(80);
    });
  });

  describe("acceptable wind (30, 50] km/h — base 30 + acceptableWind 30 = 60", () => {
    it("scores 60 (INCONSISTENT) at mid-range acceptable wind (40 km/h)", () => {
      const result = getScoreResult_Surfing({ ...base, windspeedMax: 40 });
      expect(result.score).toBe(60);
      expect(result.tier.code).toBe("INCONSISTENT");
    });

    it("scores 60 just above the ideal range (31 km/h)", () => {
      const result = getScoreResult_Surfing({ ...base, windspeedMax: 31 });
      expect(result.score).toBe(60);
    });

    it("scores 60 at the upper boundary of acceptable range (50 km/h)", () => {
      const result = getScoreResult_Surfing({ ...base, windspeedMax: 50 });
      expect(result.score).toBe(60);
    });
  });

  describe("light wind [0, 15) km/h — base 30 + lightWind 10 = 40", () => {
    it("scores 40 (RISKY) at mid-range light wind (5 km/h)", () => {
      const result = getScoreResult_Surfing({ ...base, windspeedMax: 5 });
      expect(result.score).toBe(40);
      expect(result.tier.code).toBe("RISKY");
    });

    it("scores 40 at 0 km/h wind", () => {
      const result = getScoreResult_Surfing({ ...base, windspeedMax: 0 });
      expect(result.score).toBe(40);
    });

    it("scores 40 just below ideal wind (14 km/h)", () => {
      const result = getScoreResult_Surfing({ ...base, windspeedMax: 14 });
      expect(result.score).toBe(40);
    });
  });

  describe("result shape", () => {
    it("passes date through to result unchanged", () => {
      const result = getScoreResult_Surfing(base);
      expect(result.date).toBe(base.date);
    });

    it("includes a non-empty summary string", () => {
      const result = getScoreResult_Surfing(base);
      expect(result.summary).toBeTruthy();
    });

    it("summary matches the tier code", () => {
      const result = getScoreResult_Surfing({ ...base, windspeedMax: 51 }); // UNRECOMMENDED
      expect(result.summary).toContain("not recommended");
    });
  });
});
