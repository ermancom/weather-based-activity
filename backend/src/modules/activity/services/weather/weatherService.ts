import { CityForecast, ActivitiesScoreResult } from "../../../../types/cityForecast";
import { WeatherProvider } from "./weatherProvider";
import {
  getScoreResult_Skiing,
  getScoreResult_Surfing,
  getScoreResult_OutdoorSightseeing,
  getScoreResult_IndoorSightseeing,
} from "../scores";
import { NotFoundError } from "../../../../core/error/app-errors";

export class WeatherService {
  constructor(private readonly weatherProvider: WeatherProvider) {}

  async getCityForecast(city: string, countryCode?: string, days = 7): Promise<CityForecast> {
    const locations = await this.weatherProvider.geoCoordinates(city, countryCode);

    if (!locations || locations.length === 0) {
      throw new NotFoundError(`No location found for city: ${city}`);
    }

    const location = locations[0]!;
    const weatherDataList = await this.weatherProvider.getForecastForCoordinate(
      location.latitude,
      location.longitude,
      days,
    );

    const activityScoreResults: ActivitiesScoreResult[] = weatherDataList.map((weatherData) => ({
      date: weatherData.date,
      skiing: getScoreResult_Skiing(weatherData),
      surfing: getScoreResult_Surfing(weatherData),
      outdoorSightseeing: getScoreResult_OutdoorSightseeing(weatherData),
      indoorSightseeing: getScoreResult_IndoorSightseeing(weatherData),
    }));

    return {
      city: location.name,
      country: location.country,
      latitude: location.latitude,
      longitude: location.longitude,
      activityScoreResults,
    };
  }
}
