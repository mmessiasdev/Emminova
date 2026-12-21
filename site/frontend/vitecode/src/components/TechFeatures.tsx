import {
  AppWindow, ArrowRight, Boxes, BrainCircuit, Bug, Cloud, Code2, DatabaseBackup, FileSearch, GraduationCap, Headset,
  KeyRound, Lightbulb, MonitorCog, Network, Plug, RefreshCw, ScanSearch, ServerCog, Settings2, ShieldCheck, Siren,
  Smartphone, TrendingUp, Workflow, type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CinematicSection, Reveal } from '@landing/view/components/landing/ScrollFX';
import { getLandingData } from '@values/landing/landingData';

const ICONS: Record<string, LucideIcon> = {
  AppWindow, Boxes, BrainCircuit, Bug, Cloud, Code2, DatabaseBackup, FileSearch, GraduationCap, Headset, KeyRound,
  Lightbulb, MonitorCog, Network, Plug, RefreshCw, ScanSearch, ServerCog, Settings2, ShieldCheck, Siren, Smartphone,
  TrendingUp, Workflow,
};

type Feature = { icon: string; title: string; description: string; link?: string; wide?: boolean };

const data = getLandingData('tech-features.json') as { title: string; description: string; items: Feature[] };

const cardClass = 'group flex h-full flex-col rounded-[32px] border border-border bg-card p-8 transition-all card-hover';

function CardContent({ feature }: { feature: Feature }) {
  const Icon = ICONS[feature.icon] ?? AppWindow;
  return (
    <>
      <span className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-primary/10 transition-colors group-hover:bg-primary/20">
        <Icon className="h-6 w-6 text-foreground" aria-hidden />
      </span>
      <h3 className="mt-6 text-xl font-semibold text-foreground">{feature.title}</h3>
      <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">{feature.description}</p>
      {feature.link && (
        <span className="mt-auto flex items-center gap-2 pt-6 text-sm font-bold text-foreground">
          Saiba mais
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
        </span>
      )}
    </>
  );
}

/**
 * Grade de serviços das landings, no lugar do TechFeatures do theme1 (landing-segmentation.plugin.ts).
 * Mantém o visual do original e aceita `link` (rota da página do serviço) e `wide` (duas colunas) em cada item.
 */
export function TechFeatures() {
  if (!data.items?.length) return null;

  return (
    <CinematicSection id="techFeatures" className="scroll-mt-16 bg-transparent py-24 lg:py-32">
      <div className="mx-auto max-w-[1400px] px-6">
        <Reveal className="max-w-2xl">
          <h2 className="text-4xl font-bold leading-[1.1] tracking-tight text-foreground sm:text-5xl lg:text-[56px]">{data.title}</h2>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground lg:text-lg">{data.description}</p>
        </Reveal>

        <div className="mt-16 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((feature, index) => (
            <Reveal key={feature.title} delay={index * 0.05} className={`h-full ${feature.wide ? 'sm:col-span-2' : ''}`}>
              {feature.link ? (
                <Link to={feature.link} className={cardClass}><CardContent feature={feature} /></Link>
              ) : (
                <div className={cardClass}><CardContent feature={feature} /></div>
              )}
            </Reveal>
          ))}
        </div>
      </div>
    </CinematicSection>
  );
}
