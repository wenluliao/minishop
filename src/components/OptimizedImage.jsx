import { useState, useRef, useEffect } from 'react';

const PLACEHOLDER_SVG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400' viewBox='0 0 400 400'%3E%3Crect fill='%23e5e7eb' width='400' height='400'/%3E%3Ctext fill='%239ca3af' font-family='Arial' font-size='14' x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle'%3ENo Image%3C/text%3E%3C/svg%3E";

function optimizeUnsplashUrl(src, width) {
  if (!src || !src.includes('images.unsplash.com')) return src;
  try {
    const url = new URL(src);
    if (width) url.searchParams.set('w', String(width));
    url.searchParams.set('q', '75');
    url.searchParams.set('auto', 'format');
    return url.toString();
  } catch {
    return src;
  }
}

export default function OptimizedImage({
  src,
  alt = '',
  className = '',
  width,
  height,
  optimizedWidth,
}) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [inView, setInView] = useState(false);
  const imgRef = useRef(null);

  useEffect(() => {
    const el = imgRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const optimizedSrc = optimizeUnsplashUrl(src, optimizedWidth);
  const showSkeleton = !loaded && !error;

  return (
    <div
      ref={imgRef}
      className={`relative overflow-hidden bg-gray-200 ${className}`}
      style={{ width, height }}
    >
      {/* Skeleton placeholder */}
      {showSkeleton && (
        <div className="absolute inset-0 bg-gray-200 animate-pulse" />
      )}

      {/* Actual image - only load when in viewport */}
      {inView && !error && (
        <img
          src={optimizedSrc}
          alt={alt}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={() => setError(true)}
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* Error fallback */}
      {error && (
        <img
          src={PLACEHOLDER_SVG}
          alt={alt}
          className="w-full h-full object-cover"
        />
      )}
    </div>
  );
}
