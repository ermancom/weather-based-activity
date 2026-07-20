
export interface WeatherData {
  date: string;
  maxTemp: number;
  minTemp: number;
  precipitation: number;
  snowfall: number;
  windspeedMax: number;
  weatherCode: number;
  uvIndex: number;
}

export interface GeoLocation {
  name: string;
  country: string;
  countryCode: string;
  latitude: number;
  longitude: number;
}