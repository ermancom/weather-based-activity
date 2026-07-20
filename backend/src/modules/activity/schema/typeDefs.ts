export const typeDefs = `#graphql
  type RankTier {
    min: Int!
    max: Int!
    code: String!
    color: String!
    label: String!
  }

  type ScoreResult {
    score: Int!
    tier: RankTier!
    summary: String!
    date: String!
  }

  type ActivitiesScoreResult {
    date: String!
    skiing: ScoreResult!
    surfing: ScoreResult!
    outdoorSightseeing: ScoreResult!
    indoorSightseeing: ScoreResult!
  }

  type CityForecast {
    city: String!
    country: String!
    latitude: Float!
    longitude: Float!
    activityScoreResults: [ActivitiesScoreResult!]!
  }

  type Query {
    cityForecast(city: String!): CityForecast!
  }
`;
