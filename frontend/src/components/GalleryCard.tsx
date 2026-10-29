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
      {artworkCount === 0 || !imageUrl ? (
        <div className="h-40 w-full rounded-xl bg-gray-200 flex items-center justify-center">
          <span className="text-gray-500">No image yet</span>
        </div>
      ) : (
        <img
          src={imageUrl}
          alt={title}
          className="h-40 w-full rounded-xl object-cover"
        />
      )}

      <h2 className="mt-3 text-lg font-bold">{title}</h2>

      <p className="text-sm text-gray-700">{artworkCount} artworks</p>
    </div>
  );
}
