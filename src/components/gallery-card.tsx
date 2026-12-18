'use client';

import Image from 'next/image';
import React, { useState } from 'react';
import { isLocalImageUrl } from '@/utils/isLocalImageUrl';
import { ImageLightbox } from './ui/image-lightbox';

type GalleryCardProps = {
  images?: string[];
  alt?: string;
};

export const GalleryCard = ({ images, alt }: GalleryCardProps) => {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const placeholderImages = Array.from({ length: 9 }).map(
    () => '/not-found.webp'
  );

  const hasRealImages = Boolean(images && images.length > 0);
  const galleryImages = hasRealImages ? images! : placeholderImages;

  return (
    <>
      <div className='mb-4 grid h-full w-full grid-cols-3 gap-2 rounded-xl border border-border/60 bg-muted/40 p-3'>
        {galleryImages.map((src, index) => (
          <button
            key={`gallery-${alt}-${index}`}
            type='button'
            onClick={() => {
              if (!hasRealImages) return;
              setSelectedIndex(index);
              setLightboxOpen(true);
            }}
            className={`group relative h-24 w-full overflow-hidden rounded-lg ${
              hasRealImages ? 'cursor-zoom-in' : 'cursor-default'
            }`}
            aria-label={
              hasRealImages
                ? `Ver imagen ${index + 1} de ${alt || 'galería'} en pantalla completa`
                : undefined
            }
          >
            <Image
              src={src}
              alt={`${alt}-${index}`}
              fill
              className='aspect-video object-cover transition-transform duration-200 group-hover:scale-105'
              unoptimized={isLocalImageUrl(src) || src.startsWith('http')}
            />
          </button>
        ))}
      </div>

      {hasRealImages && (
        <ImageLightbox
          images={galleryImages}
          open={lightboxOpen}
          initialIndex={selectedIndex}
          title={alt}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </>
  );
};
