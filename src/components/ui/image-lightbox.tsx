'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ImageLightboxProps {
  images: string[];
  open: boolean;
  initialIndex?: number;
  title?: string;
  onClose: () => void;
}

export function ImageLightbox({
  images,
  open,
  initialIndex = 0,
  title,
  onClose
}: ImageLightboxProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  useEffect(() => {
    if (open) {
      setCurrentIndex(initialIndex);
    }
  }, [open, initialIndex]);

  const hasMultiple = images.length > 1;

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  }, [images.length]);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  }, [images.length]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (hasMultiple && e.key === 'ArrowLeft') handlePrev();
      if (hasMultiple && e.key === 'ArrowRight') handleNext();
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, hasMultiple, handlePrev, handleNext, onClose]);

  if (!open || images.length === 0 || typeof document === 'undefined') {
    return null;
  }

  const activeSrc = images[currentIndex] || images[0];

  return createPortal(
    <div
      className='fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-xs p-4'
      role='dialog'
      aria-modal='true'
      aria-label={title || 'Vista de imagen en pantalla completa'}
      onClick={onClose}
    >
      {/* Top Bar */}
      <div
        className='fixed top-0 left-0 right-0 flex items-center justify-between px-4 py-3 text-white z-10'
        onClick={(e) => e.stopPropagation()}
      >
        <div className='flex items-center gap-3 text-sm'>
          {title && <span className='font-medium truncate max-w-[60vw]'>{title}</span>}
          {hasMultiple && (
            <span className='rounded-full bg-white/15 px-2.5 py-0.5 text-xs tabular-nums'>
              {currentIndex + 1} / {images.length}
            </span>
          )}
        </div>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          onClick={onClose}
          className='h-9 w-9 rounded-full text-white hover:bg-white/20 hover:text-white'
          aria-label='Cerrar pantalla completa'
        >
          <X className='h-5 w-5' />
        </Button>
      </div>

      {/* Prev Button */}
      {hasMultiple && (
        <Button
          type='button'
          variant='ghost'
          size='icon'
          onClick={(e) => {
            e.stopPropagation();
            handlePrev();
          }}
          className='fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/50 text-white hover:bg-white/20 hover:text-white z-10'
          aria-label='Imagen anterior'
        >
          <ChevronLeft className='h-6 w-6' />
        </Button>
      )}

      {/* Main Image */}
      <div
        className='relative flex max-h-[85dvh] max-w-[92vw] items-center justify-center'
        onClick={(e) => e.stopPropagation()}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={activeSrc}
          alt={title ? `${title} - ${currentIndex + 1}` : 'Imagen ampliada'}
          className='max-h-[85dvh] max-w-[92vw] rounded-lg object-contain shadow-2xl select-none'
        />
      </div>

      {/* Next Button */}
      {hasMultiple && (
        <Button
          type='button'
          variant='ghost'
          size='icon'
          onClick={(e) => {
            e.stopPropagation();
            handleNext();
          }}
          className='fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/50 text-white hover:bg-white/20 hover:text-white z-10'
          aria-label='Imagen siguiente'
        >
          <ChevronRight className='h-6 w-6' />
        </Button>
      )}
    </div>,
    document.body
  );
}

interface ZoomableImageTriggerProps {
  src: string;
  alt: string;
  children: React.ReactNode;
  className?: string;
}

export function ZoomableImageTrigger({
  src,
  alt,
  children,
  className
}: ZoomableImageTriggerProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div
        role='button'
        tabIndex={0}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={`group relative cursor-zoom-in ${className || ''}`}
        aria-label={`Ampliar imagen: ${alt}`}
      >
        {children}
        <span className='pointer-events-none absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100'>
          <Expand className='h-4 w-4' />
        </span>
      </div>
      <ImageLightbox
        images={[src]}
        open={open}
        title={alt}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
