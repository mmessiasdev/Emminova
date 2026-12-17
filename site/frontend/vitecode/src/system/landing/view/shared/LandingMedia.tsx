import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import type { LandingMedia as LandingMediaData } from "@landing/model/landingTypes";
import type { LandingConfiguration } from "@landing/model/landingTypes";

interface LandingMediaProps {
  media?: LandingMediaData;
  priority?: boolean;
  className?: string;
}

type MediaPolicy = LandingConfiguration["media"];

const defaultMediaPolicy: MediaPolicy = {
  resolution: { width: 1920, height: 1080 },
  fit: "cover",
};

const LandingMediaPolicyContext = createContext<MediaPolicy>(defaultMediaPolicy);

export function LandingMediaPolicyProvider({ policy, children }: { policy: MediaPolicy; children: ReactNode }) {
  return <LandingMediaPolicyContext.Provider value={policy}>{children}</LandingMediaPolicyContext.Provider>;
}

export function useLandingMediaAttributes() {
  const policy = useContext(LandingMediaPolicyContext);
  const { width, height } = policy.resolution;
  return {
    "data-landing-media": "content",
    width,
    height,
    style: {
      aspectRatio: `${width} / ${height}`,
      objectFit: policy.fit,
    } as CSSProperties,
  } as const;
}

export function LandingMedia({ media, priority = false, className }: LandingMediaProps) {
  const presentation = useLandingMediaAttributes();
  if (!media?.url?.trim()) return null;
  if (media.type === "video") {
    return (
      <video
        {...presentation}
        src={media.url}
        poster={media.poster}
        aria-label={media.alt || undefined}
        className={className}
        preload={priority ? "metadata" : "none"}
        muted
        playsInline
      />
    );
  }
  return (
    <img
      {...presentation}
      src={media.url}
      alt={media.alt}
      className={className}
      loading={priority ? "eager" : "lazy"}
    />
  );
}
