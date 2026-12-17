import {
  Activity,
  Baby,
  Bot,
  Box,
  CalendarCheck2,
  CalendarClock,
  CalendarHeart,
  FileCheck2,
  Heart,
  Images,
  Sparkles,
  UserRound,
  Video,
  WandSparkles,
  Building2,
  Camera,
  Circle,
  Code,
  Database,
  FileText,
  FolderKanban,
  Globe,
  History,
  Info,
  Layers3,
  LayoutGrid,
  Mail,
  MessageCircle,
  MessageSquare,
  PackageSearch,
  Paintbrush,
  Palette,
  Rocket,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Star,
  Store,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  // Saúde (Emmidoctor)
  Activity, Baby, Bot, CalendarCheck2, CalendarClock, CalendarHeart, FileCheck2,
  Heart, Images, Sparkles, UserRound, Video, WandSparkles,
  Box, Building2, Camera, Code, Database, FileText, FolderKanban, Globe, History,
  Info, Layers3, LayoutGrid, Mail, MessageCircle, MessageSquare, PackageSearch,
  Paintbrush, Palette, Rocket, Search, ShieldCheck, ShoppingBag, Smartphone,
  Star, Store, TrendingUp, Users,
};

interface LandingIconProps {
  name?: string;
  label?: string;
  decorative?: boolean;
  className?: string;
}

export function LandingIcon({ name, label, decorative = false, className }: LandingIconProps) {
  const Icon = (name && iconMap[name]) || Circle;
  return (
    <Icon
      className={className}
      aria-hidden={decorative || !label ? true : undefined}
      role={!decorative && label ? "img" : undefined}
      aria-label={!decorative ? label : undefined}
      focusable="false"
    />
  );
}
