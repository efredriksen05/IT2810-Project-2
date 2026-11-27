import type { Artwork } from "../../types/Artwork";

type ArtworkDetailsProps = {
  artwork: Artwork;
  className?: string;
};

// Displays artwork details on both mobile and desktop
export default function ArtworkDetails({
  artwork,
  className = "",
}: ArtworkDetailsProps) {
  const place = [artwork.city, artwork.country].filter(Boolean).join(", ");

  const details = [
    { label: "Medium", value: artwork.medium },
    { label: "Place", value: place },
    { label: "Culture", value: artwork.culture },
    { label: "Period", value: artwork.period },
    { label: "Dimensions", value: artwork.dimensions },
  ].filter((detail) => detail.value);

  return (
    <section className={className}>
      <h2 className="font-serif text-3xl">Details</h2>

      <dl className="mt-4 border-t border-gray-300 dark:border-border-dark">
        {details.map((detail) => (
          <div
            key={detail.label}
            className="grid grid-cols-[110px_1fr] gap-6 py-4 sm:grid-cols-[200px_1fr] lg:grid-cols-[110px_1fr]"
          >
            <dt className="font-medium">{detail.label}</dt>

            <dd className="text-gray-500 dark:text-gray-400">{detail.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
