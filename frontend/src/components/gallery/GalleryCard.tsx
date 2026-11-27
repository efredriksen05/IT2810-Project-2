import { Link } from "react-router-dom";
import { useState } from "react";

type GalleryCardProps = {
  id: string;
  title: string;
  artworkCount: number;
  imageUrls: string[];
};

export default function GalleryCard({
  id,
  title,
  artworkCount,
  imageUrls: coverImageUrls,
}: GalleryCardProps) {
  const [unavailableUrls, setUnavailableUrls] = useState<string[]>([]);
  const imageUrls = [...new Set(coverImageUrls)].filter(
    (url) => !unavailableUrls.includes(url),
  );
  function hideUnavailableImage(url: string) {
    setUnavailableUrls((previous) => [...previous, url]);
  }

  return (
    <Link
      to={`/galleries/${id}`}
      className="block w-full sm:w-64 max-w-full min-w-0 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark"
    >
      {imageUrls.length === 0 ? (
        <div className="flex aspect-8/5 w-full items-center justify-center rounded-xl bg-gray-200 dark:bg-surface-hover-dark">
          <span className="text-gray-600 dark:text-gray-400">No image yet</span>
        </div>
      ) : imageUrls.length === 1 ? (
        <img
          src={imageUrls[0]}
          alt=""
          loading="lazy"
          onError={() => hideUnavailableImage(imageUrls[0])}
          className="aspect-8/5 w-full rounded-xl object-cover"
        />
      ) : imageUrls.length === 2 ? (
        <div className="grid aspect-8/5 grid-cols-2 overflow-hidden rounded-xl">
          {imageUrls.map((imageUrl) => (
            <img
              key={imageUrl}
              src={imageUrl}
              alt=""
              loading="lazy"
              onError={() => hideUnavailableImage(imageUrl)}
              className="h-full w-full object-cover"
            />
          ))}
        </div>
      ) : (
        <div className="grid aspect-8/5 grid-cols-[1.6fr_1fr] grid-rows-2 overflow-hidden rounded-xl">
          <img
            src={imageUrls[0]}
            alt=""
            loading="lazy"
            onError={() => hideUnavailableImage(imageUrls[0])}
            className="row-span-2 h-full w-full object-cover"
          />

          <img
            src={imageUrls[1]}
            alt=""
            loading="lazy"
            onError={() => hideUnavailableImage(imageUrls[1])}
            className="h-full w-full object-cover"
          />

          <img
            src={imageUrls[2]}
            alt=""
            loading="lazy"
            onError={() => hideUnavailableImage(imageUrls[2])}
            className="h-full w-full object-cover"
          />
        </div>
      )}

      <h3 className="mt-3 text-lg font-bold wrap-anywhere">{title}</h3>

      <p className="text-sm text-gray-700 dark:text-gray-300">
        {artworkCount} {artworkCount === 1 ? "artwork" : "artworks"}
      </p>
    </Link>
  );
}
