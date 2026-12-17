import { useState, useEffect } from "react"
import { goToSection, LANDING_PATH } from "@landing/view/shared/landingPath"
import { Menu, X, Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { Button } from "@landing/view/components/ui/button"
import { Link, useNavigate } from "react-router-dom"
import { branding } from "@values/config/branding"
import headerData from "@values/data/header.json"
import { useLandingPerformance } from "@landing/controller/performance/LandingPerformanceProvider"

const navLinks = headerData.navLinks.filter(
    (link: any) => link.showIf !== "hasAppStore" || (branding.appStoreUrl || branding.playStoreUrl)
)
const { ctaButtons } = headerData

interface HeaderProps {
    /** Controls header visibility state. When false, nav/CTA elements are hidden. Defaults to true. */
    scrolled?: boolean
}

const showChangeTheme = (headerData as { showChangeTheme?: boolean }).showChangeTheme !== false

export function Header({ scrolled = true }: HeaderProps) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const { theme, setTheme } = useTheme()
    const [mounted, setMounted] = useState(false)
    const navigate = useNavigate()
    const { scrollBehavior } = useLandingPerformance()

    useEffect(() => {
        setMounted(true)
    }, [])

    const toggleTheme = () => {
        setTheme(theme === "dark" ? "light" : "dark")
    };

    const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
        if (href.startsWith("#") || href.startsWith("/#")) {
            e.preventDefault()
            const targetId = href.includes("#") ? href.split("#")[1] : ""
            if (!targetId) return

            // Rola se a secao esta nesta pagina (id ou apelido); senao abre a landing nela.
            goToSection(targetId, navigate, scrollBehavior)
            setMobileMenuOpen(false)
        }
    }

    const handleLogoClick = (e: React.MouseEvent) => {
        if (window.location.pathname !== "/") {
            window.scrollTo(0, 0)
        } else {
            e.preventDefault()
            window.scrollTo({ top: 0, behavior: scrollBehavior })
        }
        setMobileMenuOpen(false)
    }

    const openExternalCta = (url: string) => {
        window.open(url, "_blank", "noopener,noreferrer")
        setMobileMenuOpen(false)
    }

    return (
        <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${scrolled
            ? "bg-background/80 backdrop-blur-md border-b border-border"
            : "bg-transparent border-transparent"
            }`}>
            <nav className="mx-auto flex max-w-[1400px] items-center justify-between px-6 py-4">
                {/* Logo */}
                <Link to="/" onClick={handleLogoClick} className="flex items-center gap-3 group transition-all duration-500 opacity-100">
                    <img
                        src={branding.logo}
                        alt={`Logo ${branding.name}`}
                        className="h-9 w-auto object-contain rounded-md transition-transform group-hover:scale-105"
                        width="150"
                        height="36"
                    />
                    <span className="text-lg font-bold tracking-tight text-foreground transition-all duration-500">
                        {branding.name}
                    </span>
                </Link>

                {/* Center Nav */}
                <div className={`hidden items-center gap-1 lg:flex transition-all duration-500 ${scrolled ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 pointer-events-none'}`}>
                    {navLinks.map((link) => (
                        link.href.startsWith("/") && !link.href.includes("#") ? (
                            <Link
                                key={link.label}
                                to={link.href}
                                className="rounded-md px-3 py-1.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
                            >
                                {link.label}
                            </Link>
                        ) : (
                            <a
                                key={link.label}
                                href={link.href.startsWith("#") ? `${LANDING_PATH}${link.href}` : link.href}
                                onClick={(e) => handleLinkClick(e, link.href)}
                                className="rounded-md px-3 py-1.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
                            >
                                {link.label}
                            </a>
                        )
                    ))}
                </div>

                {/* Right - sempre visível (fixo no topo) */}
                <div className="hidden items-center gap-3 lg:flex">
                    {showChangeTheme && (
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={toggleTheme}
                        aria-label="Alternar tema"
                        className="w-9 h-9 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors mr-2"
                    >
                        {mounted && (theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />)}
                    </Button>
                    )}
                    {ctaButtons.secondary.label !== "" && (
                        <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="rounded-lg border-border/80 bg-background/70 text-[13px] font-medium px-4 h-8 text-foreground hover:bg-secondary/60 transition-colors"
                        >
                            <a href={ctaButtons.secondary.path} target="_blank" rel="noopener noreferrer">
                                {ctaButtons.secondary.label}
                            </a>
                        </Button>
                    )}

                    {ctaButtons.primary.label !== "" && (
                        <Button
                            size="sm"
                            onClick={() => openExternalCta(ctaButtons.primary.path)}
                            className="rounded-lg bg-foreground text-background hover:bg-foreground/90 text-[13px] font-medium px-4 h-8 transition-colors"
                        >
                            {ctaButtons.primary.label}
                        </Button>
                    )}
                </div>

                {/* Mobile toggle - sempre visível (fixo no topo) */}
                <div className="flex items-center gap-2 lg:hidden">
                    {showChangeTheme && (
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={toggleTheme}
                        aria-label="Alternar tema"
                        className="w-9 h-9 rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                    >
                        {mounted && (theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />)}
                    </Button>
                    )}
                    {ctaButtons.primary.label !== "" && (
                        <Button
                            size="sm"
                            onClick={() => openExternalCta(ctaButtons.primary.path)}
                            className="hidden min-[420px]:inline-flex rounded-lg bg-foreground text-background hover:bg-foreground/90 text-[13px] font-medium px-3 h-8 transition-colors"
                        >
                            {ctaButtons.primary.label}
                        </Button>
                    )}
                    <button
                        type="button"
                        className="text-foreground p-1"
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"}
                    >
                        {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                    </button>
                </div>
            </nav>

            {mobileMenuOpen && (
                <div className="border-t border-border bg-background lg:hidden transition-colors duration-300">
                    <div className="flex flex-col gap-1 px-6 py-4">
                        {navLinks.map((link) => (
                            link.href.startsWith("/") && !link.href.includes("#") ? (
                                <Link
                                    key={link.label}
                                    to={link.href}
                                    className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                                    onClick={() => setMobileMenuOpen(false)}
                                >
                                    {link.label}
                                </Link>
                            ) : (
                                <a
                                    key={link.label}
                                    href={link.href.startsWith("#") ? `${LANDING_PATH}${link.href}` : link.href}
                                    onClick={(e) => handleLinkClick(e, link.href)}
                                    className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                                >
                                    {link.label}
                                </a>
                            )
                        ))}
                        <div className="mt-3 flex flex-col gap-2">

                            <Button
                                onClick={() => openExternalCta(ctaButtons.primary.path)}
                                className="rounded-lg bg-foreground text-background hover:bg-foreground/90 text-sm font-medium w-full transition-colors"
                            >
                                {ctaButtons.primary.label}
                            </Button>
                            {ctaButtons.secondary.label !== "" && (
                                <Button
                                    asChild
                                    variant="outline"
                                    className="rounded-lg border-border/80 bg-background/70 text-sm font-medium text-foreground hover:bg-secondary/60 w-full transition-colors"
                                >
                                    <a
                                        href={ctaButtons.secondary.path}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() => setMobileMenuOpen(false)}
                                    >
                                        {ctaButtons.secondary.label}
                                    </a>
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </header>
    )
}
