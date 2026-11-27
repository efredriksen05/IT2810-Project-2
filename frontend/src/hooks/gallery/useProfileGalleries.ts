import { useQuery } from "@apollo/client/react";
import { useState } from "react";
import { GET_PROFILE_GALLERIES } from "./galleryQueries";

const PAGE_SIZE = 12;

export function useProfileGalleries() {
  const [page, setPage] = useState(1);
  const { data, previousData, loading, error } = useQuery(
    GET_PROFILE_GALLERIES,
    { variables: { limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE } },
  );
  const current = data?.profileGalleries;
  const totalCount =
    (current ?? previousData?.profileGalleries)?.totalCount ?? 0;
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  // The last page may disappear after a gallery is deleted.
  const lastPage = Math.max(1, totalPages);
  if (current && !loading && page > lastPage) setPage(lastPage);

  return {
    galleries: current?.galleries ?? [],
    isLoading: loading && !current,
    error: error?.message ?? "",
    page,
    totalPages,
    setPage,
  };
}
