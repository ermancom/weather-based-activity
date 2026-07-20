import { WeatherService } from "../services/weather/weatherService";
import { CityForecast } from "../../../types/cityForecast";

export function buildResolvers(weatherService: WeatherService) {
  return {
    Query: {
cityForecast: (
        _: unknown,
        args: { city: string },
      ): Promise<CityForecast> => weatherService.getCityForecast(args.city),
    },
  };
}
