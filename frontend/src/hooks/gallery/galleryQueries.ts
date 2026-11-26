import { gql, type TypedDocumentNode } from "@apollo/client";
import type { Gallery, GalleryPage } from "../../types/Gallery";

type MyGalleriesData = {
  myGalleries: Gallery[];
};

type GalleryData = {
  gallery: GalleryPage | null;
};

type GalleryVariables = {
  id: string;
  limit: number;
  offset: number;
};

export const GET_MY_GALLERIES: TypedDocumentNode<MyGalleriesData> = gql`
  query GetMyGalleries {
    myGalleries {
      id
      userId
      title
      artworkIds
    }
  }
`;

export const GET_GALLERY: TypedDocumentNode<GalleryData, GalleryVariables> =
  gql`
    query GetGallery($id: ID!, $limit: Int!, $offset: Int!) {
      gallery(id: $id, limit: $limit, offset: $offset) {
        id
        title
        totalCount
        artworks {
          id
          title
          artist_display
          image_url
        }
      }
    }
  `;
