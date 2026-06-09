import { useState, useRef, useEffect } from "react";

const FALLBACK_SRC =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Crect width='100%25' height='100%25' fill='%23f3f4f6'/%3E%3Ctext x='50%25' y='45%25' dominant-baseline='middle' text-anchor='middle' fill='%239ca3af' font-family='sans-serif' font-size='40'%3E%F0%9F%96%BC%3C/text%3E%3Ctext x='50%25' y='58%25' dominant-baseline='middle' text-anchor='middle' fill='%239ca3af' font-family='sans-serif' font-size='14'%3EImage unavailable%3C/text%3E%3C/svg%3E";

/**
 * Optimize Unsplash URLs by appending size/quality params.
 * Reduces full-res images to 800px wide, 75% quality, auto format.
 */
function optimizeUrl(src) {
  if (!src) return src;
  if (src.includes("images.unsplash.com") && !src.includes("w=")) {
    const separator = src.includes("?") ? "&" : "?";
    return `${src}${separator}w=800&q=75&auto=format&fit=crop`;
  }
  return src;
}

/**
 * Drop-in replacement for <img> with lazy loading, placeholder, and optimization.
 *
 * Props:
 *   src         - image URL
 *   alt         - alt text
 *   className   - classes for the wrapper div (sizing, border-radius, shadow, etc.)
 *   imgClassName - classes for the inner <img> (hover:scale-*, transition, duration, etc.)
 *   eager       - set true for above-the-fold images (disables lazy loading)
 *
 * The wrapper div gets sizing/shape classes; the inner img gets hover/transition classes.
 */
export default function LazyImage({
  src,
  alt = "",
  className = "",
  imgClassName = "",
  eager = false,
  onClick,
  ...rest
}) {
  const [status, setStatus] = useState("loading"); // loading | loaded | error
  const imgRef = useRef(null);

  const finalSrc = status === "error" ? FALLBACK_SRC : optimizeUrl(src);

  // Handle already-cached images
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img?.naturalWidth > 0) {
      setStatus("loaded");
    }
  }, []);

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      onClick={onClick}
      {...rest}
    >
      {/* Skeleton placeholder — visible while image loads */}
      {status === "loading" && (
        <div className="absolute inset-0 bg-gray-200 animate-pulse" />
      )}

      {/* Error fallback — shown when image fails to load */}
      {status === "error" && (
        <div className="absolute inset-0 bg-gray-100 flex items-center justify-center">
          <svg
            className="w-12 h-12 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
        </div>
      )}

      {/* Actual image */}
      <img
        ref={imgRef}
        src={finalSrc}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onLoad={() => setStatus("loaded")}
        onError={() => setStatus("error")}
        className={`w-full h-full object-cover transition-opacity duration-500 ${
          status === "loaded" ? "opacity-100" : "opacity-0"
        } ${imgClassName}`}
      />
    </div>
  );
}
