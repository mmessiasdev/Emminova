import type { SyntheticEvent } from "react";
import type { LandingMedia as LandingMediaData } from "@landing/model/landingTypes";
import { useLandingMediaAttributes } from "./LandingMedia";

/** Link do YouTube/Vimeo vira URL de incorporacao; arquivo de video devolve null. */
export function videoEmbedUrl(value: string) {
  try {
    const url = new URL(value, window.location.origin);
    if (url.hostname.includes("youtube.com")) {
      const id = url.pathname.startsWith("/embed/") ? url.pathname.split("/")[2] : url.searchParams.get("v");
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (url.hostname === "youtu.be") return `https://www.youtube-nocookie.com/embed/${url.pathname.slice(1)}`;
    if (url.hostname.includes("vimeo.com")) {
      const id = url.pathname.split("/").filter(Boolean).pop();
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

/** Ajusta a moldura (elemento pai, que cada tema estiliza em 16:9) a proporcao real do video,
 * para videos verticais (celular) nao ficarem cortados nem com barras laterais. */
function fitFrameToVideo(event: SyntheticEvent<HTMLVideoElement>) {
  const video = event.currentTarget;
  const { videoWidth, videoHeight } = video;
  if (!videoWidth || !videoHeight) return;
  const ratio = videoWidth / videoHeight;
  const maxHeightVh = 80;
  video.style.objectFit = "contain";
  // Cada tema envolve o video em uma ou mais molduras com proporcao propria: ajusta todas
  // as que tem aspect-ratio ate a secao, e a mais externa define a largura.
  const frames: HTMLElement[] = [];
  for (let el = video.parentElement; el && el.tagName !== "SECTION" && el !== document.body; el = el.parentElement) {
    if (getComputedStyle(el).aspectRatio !== "auto") frames.push(el);
  }
  frames.forEach((frame, index) => {
    frame.style.aspectRatio = `${videoWidth} / ${videoHeight}`;
    frame.style.maxHeight = "none";
    frame.style.maxWidth = "none";
    frame.style.marginInline = "auto";
    frame.style.width = index === frames.length - 1 ? `min(100%, ${(ratio * maxHeightVh).toFixed(2)}vh)` : "100%";
  });
}

/** Player de video da landing: iframe para YouTube/Vimeo, <video> com controles para arquivo. */
export function LandingVideo({ media }: { media: LandingMediaData }) {
  const presentation = useLandingMediaAttributes();
  const embed = videoEmbedUrl(media.url);
  if (embed) {
    return <iframe {...presentation} src={embed} title={media.alt || "Video"} loading="lazy" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />;
  }
  return (
    <video
      {...presentation}
      src={media.url}
      poster={media.poster}
      aria-label={media.alt || undefined}
      controls
      preload="metadata"
      playsInline
      onLoadedMetadata={fitFrameToVideo}
    />
  );
}
