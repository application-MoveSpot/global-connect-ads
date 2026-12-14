import { Check } from "lucide-react";

interface FeatureItemProps {
  children: React.ReactNode;
}

export function FeatureItem({ children }: FeatureItemProps) {
  return (
    <li className="flex items-start gap-3 text-left">
      <Check className="h-5 w-5 text-signal shrink-0 mt-0.5" />
      <span className="text-sm text-muted-foreground leading-snug">{children}</span>
    </li>
  );
}
