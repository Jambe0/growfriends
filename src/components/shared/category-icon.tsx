import {
  BookOpen,
  FlaskConical,
  Home,
  Laptop,
  Package,
  PenTool,
  Shirt,
  type LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  "book-open": BookOpen,
  "pen-tool": PenTool,
  laptop: Laptop,
  "flask-conical": FlaskConical,
  home: Home,
  shirt: Shirt,
  package: Package,
};

export function CategoryIcon({
  iconName,
  className = "h-5 w-5",
}: {
  iconName: string;
  className?: string;
}) {
  const Icon = ICON_MAP[iconName] ?? Package;
  return <Icon className={className} aria-hidden="true" />;
}
