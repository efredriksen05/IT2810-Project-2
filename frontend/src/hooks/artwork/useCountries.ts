import { gql, type TypedDocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";

type CountriesData = {
  countries: string[];
};

const GET_COUNTRIES: TypedDocumentNode<CountriesData> = gql`
  query CountryOptions {
    countries
  }
`;

export function useCountries(enabled = true) {
  const { data, loading, error } = useQuery(GET_COUNTRIES, {
    skip: !enabled,
    fetchPolicy: "cache-first",
  });

  return {
    countries: enabled ? (data?.countries ?? []) : [],
    loading: enabled && loading,
    error: enabled ? (error?.message ?? "") : "",
  };
}
