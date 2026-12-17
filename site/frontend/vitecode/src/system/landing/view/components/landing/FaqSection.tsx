import { Plus } from "lucide-react"
import type { LandingSection } from "@landing/model/landingTypes"
import { interpolateLandingText } from "@landing/view/shared/interpolateLandingText"
import { LandingAction } from "@landing/view/shared/LandingAction"
import { LandingFaq } from "@landing/view/shared/LandingFaq"
import { sectionActions } from "@landing/view/shared/sectionVisibility"
import { CinematicSection, Reveal } from "./ScrollFX"

/** Perguntas frequentes do theme1 (dados do faq.json via landingContent). */
export function FaqSection({ section }: { section: LandingSection }) {
    if (!section.items.length) return null

    return (
        <CinematicSection id="faq" className="py-16 lg:py-24 bg-transparent">
            <div className="mx-auto grid max-w-[1400px] gap-10 px-6 lg:grid-cols-12 lg:gap-16" data-section-id="faq">
                <Reveal className="lg:col-span-5">
                    {section.eyebrow && (
                        <span className="text-[11px] font-black uppercase tracking-[0.25em] text-primary">
                            {interpolateLandingText(section.eyebrow)}
                        </span>
                    )}
                    {section.title && (
                        <h2 className="mt-3 text-3xl font-bold leading-[1.1] tracking-tight text-foreground sm:text-4xl lg:text-[clamp(2rem,3.4vw,3rem)]">
                            {interpolateLandingText(section.title)}
                        </h2>
                    )}
                    {section.description && (
                        <p className="mt-4 text-sm leading-relaxed text-muted-foreground lg:text-lg">
                            {interpolateLandingText(section.description)}
                        </p>
                    )}
                    <div className="mt-8 flex flex-wrap gap-3">
                        {sectionActions(section).map((action) => (
                            <LandingAction
                                key={action.label}
                                action={action}
                                className="inline-flex h-12 items-center rounded-full bg-foreground px-7 text-sm font-bold text-background transition-transform hover:scale-105 active:scale-95"
                            />
                        ))}
                    </div>
                </Reveal>

                <Reveal className="lg:col-span-7" delay={0.05}>
                    <LandingFaq
                        items={section.items}
                        icon={<Plus className="h-4 w-4" />}
                        classes={{
                            list: "grid gap-3",
                            item: "rounded-[20px] bg-secondary/30 transition-colors duration-300 data-[open=true]:bg-secondary/60",
                            question: "group flex w-full items-center gap-4 px-6 py-5 text-left text-base font-bold text-foreground lg:text-lg [&>span:not([aria-hidden])]:flex-1",
                            icon: "flex h-9 w-9 flex-none items-center justify-center rounded-full bg-white/5 text-foreground/80 transition-transform duration-300 group-data-[open=true]:rotate-45 group-data-[open=true]:bg-primary group-data-[open=true]:text-primary-foreground",
                            answer: "invisible grid grid-rows-[0fr] transition-[grid-template-rows,visibility] duration-500 data-[open=true]:visible data-[open=true]:grid-rows-[1fr] motion-reduce:transition-none",
                            answerInner: "min-h-0 overflow-hidden [&>p]:px-6 [&>p]:pb-6 [&>p]:pr-16 [&>p]:text-sm [&>p]:leading-relaxed [&>p]:text-muted-foreground lg:[&>p]:text-base",
                        }}
                    />
                </Reveal>
            </div>
        </CinematicSection>
    )
}
