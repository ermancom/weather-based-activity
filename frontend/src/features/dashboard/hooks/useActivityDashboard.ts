import { useState } from "react";
import { useQuery } from "@apollo/client/react";
import { GET_CITY_FORECAST } from "../api/queries";
import type { CityForecast } from "@weather-activity/shared";

export type { RankTier, RankTierCode, RankTierColor, RankTierLabel, ScoreResult, ActivitiesScoreResult, CityForecast } from "@weather-activity/shared";

interface UseActivityDashboardReturn {
  searchTerm: string;
  setSearchTerm: (value: string) => void;
  handleSearchSubmit: () => void;
  loading: boolean;
  error: string | null;
  forecast: CityForecast | null;
}

export function useActivityDashboard(): UseActivityDashboardReturn {
  const [searchTerm, setSearchTerm] = useState("");
  const [submittedCity, setSubmittedCity] = useState("");

  const { loading, error, data } = useQuery(
    GET_CITY_FORECAST,
    {
      variables: { city: submittedCity },
      skip: submittedCity === "",
    }
  );

  const handleSearchSubmit = () => {
    const trimmed = searchTerm.trim();
    if (trimmed) {
      setSubmittedCity(trimmed);
    }
  };

  return {
    searchTerm,
    setSearchTerm,
    handleSearchSubmit,
    loading,
    error: error?.message ?? null,
    forecast: data?.cityForecast ?? null,
  };
}
