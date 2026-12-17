import { Link } from 'react-router-dom';
import { ShieldCheck, Database, Layers3 } from 'lucide-react';
import complianceData from '@values/data/compliance.json';
import { CinematicSection, Reveal } from './ScrollFX';

const icons = {
    Layers3,
    Database,
    ShieldCheck,
} as const;

export function ComplianceSection() {
    const eyebrow = complianceData.eyebrow?.trim() || ''
    const title = complianceData.title?.trim() || ''
    const description = complianceData.description?.trim() || ''
    const items = Array.isArray(complianceData.items)
        ? complianceData.items.filter(
            (item) =>
                item &&
                !!item.title?.trim() &&
                !!item.description?.trim() &&
                (item.icon as keyof typeof icons) in icons,
        )
        : []
    const links = Array.isArray(complianceData.links)
        ? complianceData.links.filter((link) => link && !!link.label?.trim() && !!link.to?.trim())
        : []

    return (
        <CinematicSection id="conformidade" className="relative overflow-hidden py-24 lg:py-32 bg-transparent">
            <div className="pointer-events-none absolute inset-0">
                <div className="absolute left-1/2 top-0 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-primary/10 blur-[140px]" />
            </div>

            <div className="relative mx-auto max-w-[1400px] px-6">
                <Reveal className="max-w-3xl">
                    {eyebrow ? (
                        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-primary">{eyebrow}</p>
                    ) : null}
                    {title ? (
                        <h2 className="mt-4 text-3xl font-black tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                            {title}
                        </h2>
                    ) : null}
                    {description ? (
                        <p className="mt-5 text-base leading-8 text-muted-foreground">
                            {description}
                        </p>
                    ) : null}
                </Reveal>

                {items.length > 0 ? (
                    <div className="mt-12 grid gap-4 lg:grid-cols-3">
                        {items.map((item) => {
                            const Icon = icons[item.icon as keyof typeof icons];
                            return (
                                <Reveal key={item.title} className="h-full">
                                    <article className="h-full rounded-3xl border border-border/70 bg-card/70 p-6 shadow-lg backdrop-blur-sm">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                                            <Icon className="h-6 w-6" />
                                        </div>
                                        <h3 className="mt-5 text-xl font-bold text-foreground">{item.title}</h3>
                                        <p className="mt-3 text-sm leading-7 text-muted-foreground">{item.description}</p>
                                    </article>
                                </Reveal>
                            );
                        })}
                    </div>
                ) : null}

                {links.length > 0 ? (
                    <Reveal className="mt-8 flex flex-wrap items-center gap-4 text-sm">
                        {links.map((link) => (
                            <Link
                                key={link.to}
                                to={link.to!}
                                className="rounded-full border border-border bg-background px-5 py-2.5 font-medium text-foreground transition-colors hover:bg-secondary/60"
                            >
                                {link.label}
                            </Link>
                        ))}
                    </Reveal>
                ) : null}
            </div>
        </CinematicSection>
    );
}