import {
  BookOpen,
  Dumbbell,
  FileSearch,
  Info,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  MessagesSquare,
  MonitorSmartphone,
  Route,
  type LucideIcon,
} from "lucide-react";
import { groups } from "@/lib/concepts";
import { kebab } from "@/lib/navigation";
import { categoryMeta } from "../Overview/categories";

const BY_ID: Record<string, LucideIcon> = {
  overview: LayoutDashboard,
  method: ListChecks,
  "case-studies": BookOpen,
  "frontend-system-design": MonitorSmartphone,
  exercises: Dumbbell,
  "code-reviews": FileSearch,
  "interview-qa": MessagesSquare,
  "whats-new": Megaphone,
  about: Info,
  ...Object.fromEntries(groups.map((group) => [`group:${kebab(group.title)}`, categoryMeta(group.title).Icon])),
};

export function navIcon(id: string): LucideIcon {
  return BY_ID[id] ?? Route;
}
