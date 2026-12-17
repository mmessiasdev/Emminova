import { useRef, useEffect, useState, type ReactNode } from 'react';
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Header } from '../landing/Header';
import { Footer } from '../landing/Footer';
import { useScrollAnimation } from '@landing/controller/hooks/useScrollAnimation';
import { useLocation } from 'react-router-dom';
import { Molecules } from '@landing/view/components/ui/molecules';
import { useGsapLanding } from '@landing/controller/hooks/useGsapLanding';
import { branding } from '@values/config/branding';
import { landingConfiguration } from '@landing/model/landingContent';
import {
    LandingPerformanceScope,
    useLandingPerformance,
} from '@landing/controller/performance/LandingPerformanceProvider';

interface PublicLayoutProps {
    children: ReactNode;
    /** When true, the header starts hidden and appears after scrolling 50px. Used by the landing page. */
    hideHeaderOnTop?: boolean;
}

export function PublicLayout({ children, hideHeaderOnTop = false }: PublicLayoutProps) {
    return (
        <LandingPerformanceScope motion={landingConfiguration.motion}>
            <PublicLayoutBody hideHeaderOnTop={hideHeaderOnTop}>{children}</PublicLayoutBody>
        </LandingPerformanceScope>
    );
}

function PublicLayoutBody({ children, hideHeaderOnTop = false }: PublicLayoutProps) {
    const { motionAllowed } = useLandingPerformance();
    useScrollAnimation(motionAllowed);
    useGsapLanding(motionAllowed);
    const location = useLocation();
    const glowRef = useRef<HTMLDivElement>(null);
    const [headerScrolled, setHeaderScrolled] = useState(!hideHeaderOnTop);

    // Scroll detection for header visibility — only active when hideHeaderOnTop is true
    useEffect(() => {
        if (!hideHeaderOnTop) {
            setHeaderScrolled(true);
            return;
        }

        const handleScroll = () => {
            setHeaderScrolled(window.scrollY > 50);
        };

        window.addEventListener('scroll', handleScroll);
        handleScroll();

        return () => window.removeEventListener('scroll', handleScroll);
    }, [hideHeaderOnTop]);

    useEffect(() => {
        if (!motionAllowed || !glowRef.current) return;

        const glowTween = gsap.to(glowRef.current, {
            y: 220,
            ease: "none",
            scrollTrigger: {
                trigger: document.body,
                start: "top top",
                end: "75% top",
                scrub: true,
            }
        });

        return () => {
            glowTween.kill();
            glowTween.scrollTrigger?.kill();
        };
    }, [motionAllowed]);


    return (
        <div className="min-h-screen w-full relative bg-background text-foreground selection:bg-primary/30 overflow-x-hidden font-sans transition-colors duration-300">
            <div
                ref={glowRef}
                className="absolute left-0 right-0 top-0 h-[75vh] z-0 pointer-events-none"
                style={{
                    background: "radial-gradient(ellipse 78% 55% at 50% 0%, hsl(var(--primary) / 0.08), transparent 72%)",
                }}
            />
            {motionAllowed && <Molecules
                className="absolute inset-0 z-[40]"
                quantity={100}
                color={branding.moleculesColor}
                proximity={100}
                lineOpacity={1}
                speed={.5}
                interactivityStrength={.5}
            />}
            <div className="relative z-10">
                <Header scrolled={headerScrolled} />
                <main key={location.pathname} className={`animate-fade-in ${!hideHeaderOnTop ? "pt-20" : ""}`}>
                    {children}
                </main>
                <Footer />
            </div>
        </div>
    );
}

