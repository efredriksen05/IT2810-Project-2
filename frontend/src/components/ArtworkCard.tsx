import { useState } from 'react'
import type { Artwork } from '../types/Artwork'
import './ArtworkCard.css'

type ArtworkCardProps = {
  artwork: Artwork
}

function ArtworkImage({ src, alt }: { src: string; alt: string }) {
  const [hasError, setHasError] = useState(false)

  if (hasError) {
    return (
      <div className="artwork-card__placeholder">
        Image unavailable
      </div>
    )
  }

  return (
    <img
      className="artwork-card__image"
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setHasError(true)}
    />
  )
}

export default function ArtworkCard({ artwork }: ArtworkCardProps) {
  const artist = artwork.artist?.trim() || 'Unknown artist'

  return (
    <article className="artwork-card">
      {artwork.imageUrl ? (
        <ArtworkImage
          key={artwork.imageUrl}
          src={artwork.imageUrl}
          alt={artwork.imageAlt || `${artwork.title} by ${artist}`}
        />
      ) : (
        <div className="artwork-card__placeholder">
          Image unavailable
        </div>
      )}

      <h3 className="artwork-card__title">{artwork.title}</h3>
      <p className="artwork-card__artist">{artist}</p>
    </article>
  )
}