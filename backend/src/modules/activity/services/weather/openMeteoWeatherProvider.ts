import { AppError } from "../../../../core/error/app-errors";
import { createLogger } from "../../../../core/utils/logger";
import { GeoLocation, WeatherData } from "../../../../types/weather";
import { WeatherProvider } from "./weatherProvider";

const logger = createLogger('OpenMeteo');

type GeoCityInfo = {
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  country_code: string;
  population: number;
};

export class OpenMeteoProvider implements WeatherProvider {
  private readonly geoBaseUrl = "https://geocoding-api.open-meteo.com/v1";
  private readonly forecastBaseUrl = "https://api.open-meteo.com/v1";

  async geoCoordinates(city: string, countryCode?: string, count?: number): Promise<GeoLocation[]> {
    logger.info('Geocoding request initiated', { city, countryCode, count });
    try {
      const url = new URL(`${this.geoBaseUrl}/search`);
      url.searchParams.set("name", city);
      url.searchParams.set("count", (count ?? 10).toString());
      url.searchParams.set("language", "en");
      url.searchParams.set("format", "json");
      if (countryCode?.trim()) {
        url.searchParams.set("countryCode", countryCode);
      }
      const res = await fetch(url.toString());
      if (!res.ok) throw new AppError("Failed to reach geocoding service", "UPSTREAM_ERROR", 500);
      const data = await res.json();

      const citiesInfo = data.results as GeoCityInfo[];
      if (!citiesInfo || citiesInfo.length === 0) {
        throw new AppError(`City not found: "${city}"`, "NOT_FOUND");
      }

      return citiesInfo.map((info) => ({
        name: info.name,
        country: info.country,
        latitude: info.latitude,
        longitude: info.longitude,
        countryCode: info.country_code,
      }));
    } catch (err) {
      if (err instanceof AppError) throw err;
      logger.error('Geocoding fetch failed', err, { city, countryCode });
      throw new AppError("Failed to reach geocoding service", "UPSTREAM_ERROR", 500);
    }
  }

  async getForecastForCoordinate(latitude: number, longitude: number, days: number = 7): Promise<WeatherData[]> {
    logger.info('Forecast request initiated', { latitude, longitude, days });
    try {
      const url = new URL(`${this.forecastBaseUrl}/forecast`);
      url.searchParams.set("latitude", String(latitude));
      url.searchParams.set("longitude", String(longitude));
      url.searchParams.set(
        "daily",
        ["temperature_2m_max", "temperature_2m_min", "precipitation_sum", "snowfall_sum", "windspeed_10m_max", "weathercode", "uv_index_max"].join(
          ",",
        ),
      );
      url.searchParams.set("forecast_days", days.toString());
      url.searchParams.set("timezone", "auto");
      const res = await fetch(url.toString());
      if (!res.ok) throw new AppError("Failed to reach weather forecast service", "UPSTREAM_ERROR", 500);
      const data = await res.json();

      const d = data.daily;
      return d.time.map(
        (date: string, i: number): WeatherData => ({
          date,
          maxTemp: d.temperature_2m_max[i] ?? 0,
          minTemp: d.temperature_2m_min[i] ?? 0,
          precipitation: d.precipitation_sum[i] ?? 0,
          snowfall: d.snowfall_sum[i] ?? 0,
          windspeedMax: d.windspeed_10m_max[i] ?? 0,
          weatherCode: d.weathercode[i] ?? 0,
          uvIndex: d.uv_index_max[i] ?? 0,
        }),
      );
    } catch (err) {
      if (err instanceof AppError) throw err;
      logger.error('Forecast fetch failed', err, { latitude, longitude, days });
      throw new AppError("Failed to reach weather forecast service", "UPSTREAM_ERROR", 500);
    }
  }
}
