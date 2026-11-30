export interface ParsedYouTubeVideo {
  isValid: boolean;
  videoId: string | null;
  isShort: boolean;
  embedUrl: string | null;
  thumbnailUrl: string | null;
  hqThumbnailUrl: string | null;
  watchUrl: string | null;
  error?: string;
}

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

export function parseYouTubeUrl(rawUrl?: string | null): ParsedYouTubeVideo {
  const empty: ParsedYouTubeVideo = {
    isValid: false,
    videoId: null,
    isShort: false,
    embedUrl: null,
    thumbnailUrl: null,
    hqThumbnailUrl: null,
    watchUrl: null,
  };

  if (!rawUrl || !rawUrl.trim()) {
    return empty;
  }

  const trimmed = rawUrl.trim();
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    return { ...empty, error: 'Please enter a valid YouTube or YouTube Shorts URL.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return {
      ...empty,
      error: 'URL must be from youtube.com, youtu.be, or youtube.com/shorts.',
    };
  }

  let videoId: string | null = null;
  let isShort = false;

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const seg = parsed.pathname.split('/').filter(Boolean)[0];
    if (seg) videoId = seg;
  } else {
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments[0] === 'shorts' && segments[1]) {
      videoId = segments[1];
      isShort = true;
    } else if (
      (segments[0] === 'embed' || segments[0] === 'live' || segments[0] === 'v') &&
      segments[1]
    ) {
      videoId = segments[1];
    } else if (parsed.searchParams.get('v')) {
      videoId = parsed.searchParams.get('v');
    }
  }

  if (!videoId || !YOUTUBE_ID_REGEX.test(videoId)) {
    return {
      ...empty,
      error: 'Could not extract a valid 11-character YouTube video ID from this link.',
    };
  }

  return {
    isValid: true,
    videoId,
    isShort,
    embedUrl: `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&fs=1&playsinline=1`,
    thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
    hqThumbnailUrl: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
    watchUrl: isShort
      ? `https://www.youtube.com/shorts/${videoId}`
      : `https://www.youtube.com/watch?v=${videoId}`,
  };
}

export function getYouTubeEmbedSrc(rawUrl?: string | null, autoplay = false): string | null {
  const parsed = parseYouTubeUrl(rawUrl);
  if (!parsed.isValid || !parsed.embedUrl) return null;
  return autoplay ? `${parsed.embedUrl}&autoplay=1` : parsed.embedUrl;
}
