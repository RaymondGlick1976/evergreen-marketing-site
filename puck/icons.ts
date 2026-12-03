import { DoorOpen, Hammer, Home, Layers, Paintbrush, Ruler, ShieldCheck, Sparkles, Star, Wrench, type LucideIcon } from "lucide-react";

export const ICONS: Record<string, LucideIcon> = {
  hammer: Hammer, paintbrush: Paintbrush, "door-open": DoorOpen, ruler: Ruler, sparkles: Sparkles,
  layers: Layers, wrench: Wrench, home: Home, "shield-check": ShieldCheck, star: Star,
};
export const ICON_NAMES = Object.keys(ICONS);
