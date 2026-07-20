import { WeatherData, GeoLocation } from "../../../../types/weather";

export interface WeatherProvider {
  geoCoordinates(city: string, countryCode?: string, count?: number): Promise<GeoLocation[]>;
  getForecastForCoordinate(latitude: number, longitude: number, days: number): Promise<WeatherData[]>;
}
