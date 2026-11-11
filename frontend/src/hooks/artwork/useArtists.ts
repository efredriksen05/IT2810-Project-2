import { gql, type TypedDocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";

type ArtistsData = {
  artists: string[];
};

type ArtistsVariables = {
  search: string;
  limit: number;
  offset: number;
};

const GET_ARTISTS: TypedDocumentNode<ArtistsData, ArtistsVariables> = gql`
  query ArtistOptions($search: String, $limit: Int!, $offset: Int!) {
    artists(search: $search, limit: $limit, offset: $offset)
  }
`;

export function useArtists(search = "", enabled = true) {
  const { data, loading, error } = useQuery(GET_ARTISTS, {
    variables: {
      search: search.trim(),
      limit: 50,
      offset: 0,
    },
    skip: !enabled,
    fetchPolicy: "cache-first",
    notifyOnNetworkStatusChange: true,
  });

  return {
    artists: data?.artists ?? [],
    loading: enabled && loading,
    error: enabled ? (error?.message ?? "") : "",
  };
}
