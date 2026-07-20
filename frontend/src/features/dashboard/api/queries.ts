import { gql, type TypedDocumentNode } from "@apollo/client";
import type { CityForecast } from "../hooks/useActivityDashboard";

type GetCityForecastData = { cityForecast: CityForecast };
type GetCityForecastVariables = { city: string };

export const GET_CITY_FORECAST: TypedDocumentNode<GetCityForecastData, GetCityForecastVariables> = gql`
  query GetCityForecast($city: String!) {
    cityForecast(city: $city) {
      city
      country
      activityScoreResults {
        date
        skiing {
          score
          summary
          tier {
            label
            color
            code
          }
        }
        surfing {
          score
          summary
          tier {
            label
            color
            code
          }
        }
        outdoorSightseeing {
          score
          summary
          tier {
            label
            color
            code
          }
        }
        indoorSightseeing {
          score
          summary
          tier {
            label
            color
            code
          }
        }
      }
    }
  }
`;