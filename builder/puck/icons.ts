import {
  Award, BadgeDollarSign, Clock, DoorOpen, Fence, Hammer, Home, Layers, MapPin, Paintbrush, Ruler, ShieldCheck, Sparkles, Star, Tractor, Truck, Warehouse, Wrench,
  type LucideIcon,
} from "lucide-react";

export const ICONS: Record<string, LucideIcon> = {
  hammer: Hammer, paintbrush: Paintbrush, "door-open": DoorOpen, ruler: Ruler, sparkles: Sparkles,
  layers: Layers, wrench: Wrench, home: Home, "shield-check": ShieldCheck, star: Star,
  truck: Truck, clock: Clock, "map-pin": MapPin, dollar: BadgeDollarSign, award: Award, warehouse: Warehouse, tractor: Tractor, fence: Fence,
};
export const ICON_NAMES = Object.keys(ICONS);
