import { ExternalLink, Play } from "lucide-react";
import { branding } from "@values/config/branding";
import { CinematicSection, Reveal } from "./ScrollFX";
import solutionVideoData from "@values/data/solution-video.json";

function formatText(text: string) {
    return text.replace(/{brandingName}/g, branding.name);
}

function getEmbedUrl(videoUrl: string) {
    try {
        const url = new URL(videoUrl);

        if (url.hostname.includes("youtube.com")) {
            const videoId = url.pathname.startsWith("/embed/")
                ? url.pathname.split("/")[2]
                : url.searchParams.get("v");
            return videoId ? `https://www.youtube-nocookie.com/embed/${videoId}` : null;
        }

        if (url.hostname === "youtu.be") {
            const videoId = url.pathname.slice(1);
            return videoId ? `https://www.youtube-nocookie.com/embed/${videoId}` : null;
        }

        if (url.hostname.includes("vimeo.com")) {
            const videoId = url.pathname.split("/").filter(Boolean).pop();
            return videoId ? `https://player.vimeo.com/video/${videoId}` : null;
        }
    } catch {
        return null;
    }

    return null;
}

export function SolutionVideoSection() {
    const { enabled, eyebrow, title, description, videoUrl, videoTitle } = solutionVideoData;
    const embedUrl = videoUrl ? getEmbedUrl(videoUrl) : null;
    const isDirectVideo = /\.(mp4|webm|ogg)(?:[?#].*)?$/i.test(videoUrl);

    if (!enabled || !videoUrl) return null;

    return (
        <CinematicSection id="video-solucao" className="relative overflow-hidden bg-transparent py-16 lg:py-24">
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-2/3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-[120px]" />

            <div className="relative mx-auto max-w-[1100px] px-6">
                <Reveal className="mx-auto mb-10 max-w-3xl text-center">
                    <span className="mb-4 inline-flex rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold uppercase tracking-wider text-primary">
                        {eyebrow}
                    </span>
                    <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                        {formatText(title)}
                    </h2>
                    <p className="mx-auto mt-5 max-w-2xl leading-relaxed text-muted-foreground">
                        {formatText(description)}
                    </p>
                </Reveal>

                <Reveal from="scale">
                    <div className="mx-auto w-fit max-w-full overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
                        {embedUrl ? (
                            <div className="aspect-video w-full bg-black">
                                <iframe
                                    className="h-full w-full"
                                    src={embedUrl}
                                    title={videoTitle}
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                    allowFullScreen
                                />
                            </div>
                        ) : isDirectVideo ? (
                            <video
                                className="block h-auto w-full sm:h-[66vh] sm:w-auto sm:max-w-full"
                                controls
                                preload="metadata"
                                title={videoTitle}
                            >
                                <source src={videoUrl} />
                                Seu navegador nao suporta a reproducao deste video.
                            </video>
                        ) : (
                            <a
                                href={videoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex aspect-video flex-col items-center justify-center gap-4 bg-secondary p-8 text-center transition-colors hover:bg-secondary/70"
                            >
                                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
                                    <Play className="ml-1 h-7 w-7 fill-current" />
                                </span>
                                <span className="flex items-center gap-2 font-semibold text-foreground">
                                    Assistir ao video <ExternalLink className="h-4 w-4" />
                                </span>
                            </a>
                        )}
                    </div>
                </Reveal>
            </div>
        </CinematicSection>
    );
}
