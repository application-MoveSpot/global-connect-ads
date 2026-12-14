import { Check } from "lucide-react";

interface FeatureItemProps {
  children: React.ReactNode;
}

export function FeatureItem({ children }: FeatureItemProps) {
  return (
    <li className="flex items-start gap-2">
      <Check className="h-4 w-4 text-signal shrink-0 mt-0.5" />
      <span className="text-sm text-muted-foreground">{children}</span>
    </li>
  );
}
