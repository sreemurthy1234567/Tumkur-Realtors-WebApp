interface ResponsiveYouTubePlayerProps {
  embedUrl: string;
  title: string;
  videoKey?: string;
  autoplay?: boolean;
}

export function ResponsiveYouTubePlayer({
  embedUrl,
  title,
  videoKey,
  autoplay = false,
}: ResponsiveYouTubePlayerProps) {
  const src = autoplay
    ? `${embedUrl}${embedUrl.includes('?') ? '&' : '?'}autoplay=1`
    : embedUrl;

  return (
    <div className="relative w-full aspect-video h-auto overflow-hidden bg-black">
      <iframe
        key={videoKey || src}
        src={src}
        title={title}
        className="absolute inset-0 w-full h-full border-0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </div>
  );
}
