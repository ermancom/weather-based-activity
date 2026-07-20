import { createLogger } from "../../../../core/utils/logger";
import { WeatherData, GeoLocation } from "../../../../types/weather";
import { WeatherProvider } from "./weatherProvider";
import cacheManager from "../../../../core/cache/cacheManager";

const logger = createLogger('Cache');

const GEO_TTL_MS = 60 * 60 * 1000 * 6; // 6 hours — city coords never change
const FORECAST_TTL_MS = 60 * 60 * 1000 * 4; // 4 hours — forecast updates occasionally

export class CachedWeatherProvider implements WeatherProvider {
  constructor(private readonly inner: WeatherProvider) {}

  async geoCoordinates(city: string, countryCode?: string, count?: number): Promise<GeoLocation[]> {
    const key = this.getForecastKey(city, countryCode, count);

    const cached = cacheManager.get(key) as GeoLocation[];
    if (cached) {
      logger.info('[CACHE HIT]', { key });
      return cached;
    }

    logger.info('[CACHE MISS]', { key });
    const result = await this.inner.geoCoordinates(city, countryCode, count);
    cacheManager.set(key, result, GEO_TTL_MS);
    return result;
  }

  async getForecastForCoordinate(latitude: number, longitude: number, days: number): Promise<WeatherData[]> {
    const key = this.getKey(latitude, longitude, days);
    const cached = cacheManager.get(key);
    if (cached) {
      logger.info('[CACHE HIT]', { key });
      return cached as WeatherData[];
    }

    logger.info('[CACHE MISS]', { key });
    const result = await this.inner.getForecastForCoordinate(latitude, longitude, days);
    cacheManager.set(key, result, FORECAST_TTL_MS);
    return result;
  }

  private getKey(latitude: number, longitude: number, days: number): string {
    return `lat_${latitude.toFixed(4)}_long_${longitude.toFixed(4)}_days_${days}`;
  }

  private getForecastKey(city: string, countryCode?: string, count?: number): string {
    return `forecast_city_${city.toLowerCase()}_countryCode_${countryCode?.toLowerCase() ?? "null"}_count_${count}`;
  }
}
