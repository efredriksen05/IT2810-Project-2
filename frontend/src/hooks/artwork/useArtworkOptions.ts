import { gql, type TypedDocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";

type ArtworkOptionField = "cultures" | "artPeriods";

type ArtworkOptionsData = {
  cultures?: string[];
  artPeriods?: string[];
};

const GET_ARTWORK_OPTIONS: TypedDocumentNode<ArtworkOptionsData> = gql`
  query GetArtworkOptions {
    cultures
    artPeriods
  }
`;

export function useArtworkOptions(field: ArtworkOptionField, enabled = true) {
  const { data, loading, error } = useQuery(GET_ARTWORK_OPTIONS, {
    skip: !enabled,
    fetchPolicy: "cache-first",
  });

  return {
    options: data?.[field] ?? [],
    loading: enabled && loading,
    error: enabled ? (error?.message ?? "") : "",
  };
}
