import { Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { branding } from '@values/config/branding';
import { HoverBorderGradient } from '@landing/view/components/ui/hover-border-gradient';
import { CinematicSection } from './ScrollFX';
import pricingData from "@values/data/pricing.json"

const formatText = (text: string) => {
    return text.replace(/{brandingName}/g, branding.name)
}

interface PricingPlan {
    slug: string;
    name: string;
    badge?: string;
    description: string;
    monthlyPrice: string;
    monthlyPeriod?: string;
    note?: string;
    cta: string;
    benefits: string[];
    highlighted?: boolean;
}

type LegacyPlan = { name: string; badge?: string; description: string; price: string; period?: string; note?: string; cta: string; features?: string[] };
type PricingData = { plans?: PricingPlan[]; plan?: LegacyPlan; footer_note?: string; footer_cta?: string };

/** Aceita `plans` (varios planos) ou o `plan` unico do pricing.json. */
const resolvePlans = (data: PricingData): PricingPlan[] => {
    if (Array.isArray(data.plans)) return data.plans
    if (!data.plan) return []
    const { price, period, features, ...plan } = data.plan
    return [{ ...plan, slug: 'plano', monthlyPrice: price ? `${(plan as { currency_symbol?: string }).currency_symbol || 'R$'} ${price}` : '', monthlyPeriod: period, benefits: features || [], highlighted: false }]
}

export function PricingTiers() {
    const navigate = useNavigate();
    const plans = resolvePlans(pricingData as PricingData)

    return (
        <CinematicSection id='pricing' noReveal className="py-20 px-6 md:px-8 max-w-6xl mx-auto bg-transparent">
            <div className={`grid grid-cols-1 gap-6 ${plans.length === 1 ? 'mx-auto max-w-3xl' : 'md:grid-cols-2 lg:grid-cols-3'}`}>
                {plans.map((plan) => (
                    <div
                        key={plan.slug}
                        className={`rounded-3xl p-8 md:p-10 bg-card border relative overflow-hidden shadow-xl flex flex-col ${plan.highlighted ? "border-primary/60 ring-2 ring-primary/20" : "border-border"}`}
                    >
                        {plan.highlighted && (
                            <span className="absolute top-4 right-4 px-3 py-1 rounded-full bg-primary text-primary-foreground text-[10px] uppercase font-black tracking-widest">
                                Recomendado
                            </span>
                        )}
                        <div className="space-y-3 text-center md:text-left">
                            <span className="inline-block px-4 py-1.5 rounded-full bg-primary/10 text-primary text-[10px] uppercase font-black tracking-widest mb-2">
                                {plan.badge}
                            </span>
                            <h3 className="text-3xl md:text-4xl font-black tracking-tight">{plan.name}</h3>
                            <p className="text-base text-muted-foreground">{formatText(plan.description)}</p>
                        </div>

                        <div className="flex flex-col md:flex-row md:items-baseline gap-2 py-6 border-y border-white/5">
                            <div className="flex items-baseline gap-1">
                                <span className="text-5xl md:text-6xl font-black tracking-tighter text-foreground">{plan.monthlyPrice}</span>
                                <span className="text-lg text-muted-foreground font-medium">{plan.monthlyPeriod}</span>
                            </div>
                            <p className="text-xs text-primary/60 font-medium md:ml-auto">
                                {plan.note}
                            </p>
                        </div>

                        <div className="flex justify-center w-full mt-auto">
                            <HoverBorderGradient
                                containerClassName="rounded-full w-full"
                                as="button"
                                onClick={() => navigate('/contact')}
                                className="bg-black text-white flex justify-center items-center space-x-2 py-5 px-8 w-full text-sm font-bold uppercase tracking-widest"
                            >
                                <span className="pt-0.5">{plan.cta}</span>
                            </HoverBorderGradient>
                        </div>

                        <div className="grid grid-cols-1 gap-y-4 gap-x-8 pt-4">
                            {(plan.benefits || []).map((feature) => (
                                <div key={feature} className="flex items-start gap-3 group">
                                    <div className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/20 group-hover:bg-primary transition-colors">
                                        <Check className="w-3 h-3 text-primary group-hover:text-primary-foreground" />
                                    </div>
                                    <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">{feature}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            {pricingData.footer_note && (
                <div className="mt-12 text-center">
                    <p className="text-sm text-muted-foreground max-w-xl mx-auto leading-relaxed">
                        {pricingData.footer_note}
                        <button onClick={() => navigate('/contact/demo')} className="text-primary font-bold hover:underline ml-1">
                            {pricingData.footer_cta}
                        </button>
                    </p>
                </div>
            )}
        </CinematicSection>
    );
}