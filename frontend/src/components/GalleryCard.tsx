type GalleryCardProps = {
  title: string;
  artworkCount: number;
  imageUrl: string;
};

export default function GalleryCard({
  title,
  artworkCount,
  imageUrl,
}: GalleryCardProps) {
  return (
    <div className="w-64">
      <img
        src={imageUrl}
        alt={`Preview of ${title}`}
        className="h-40 w-full rounded-xl object-cover"
      />

      <h2 className="mt-3 text-lg font-bold">{title}</h2>

      <p className="text-sm text-gray-700">{artworkCount} artworks</p>
    </div>
  );
}
