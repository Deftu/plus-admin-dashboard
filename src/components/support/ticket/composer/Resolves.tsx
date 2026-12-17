import { CircleCheck } from "lucide-react";
import { resolutionLabel } from "@/lib/support/copy";
import type { Macro, Resolution, Rule, Suggestion } from "@/lib/support/types";
import { TkBadge } from "../ui";

export function macroResolvesAs(macro: Pick<Macro, "resolves" | "resolves_as" | "actions"> | null | undefined): Resolution | null {
    if (!macro || macro.resolves === false) return null;
    return macro.resolves_as ?? macro.actions?.resolution ?? null;
}

export function ruleResolvesAs(rule: Pick<Rule, "resolves" | "resolves_as" | "set">): Resolution | null {
    if (rule.resolves === false) return null;
    return rule.resolves_as ?? rule.set?.resolution ?? null;
}

export function suggestionResolvesAs(suggestion: Suggestion): Resolution | null {
    if (!suggestion.resolves) return null;
    return suggestion.resolves_as ?? null;
}

export function resolvedText(resolution: Resolution | string, detail?: string | null): string {
    const label = resolutionLabel(resolution);
    return detail ? `${label} (${detail})` : label;
}

export function ResolvesChip({ as, label = "Resolves ticket", className }: { as: Resolution; label?: string; className?: string }) {
    return (
        <TkBadge tone="green" square icon={<CircleCheck />} title={`Resolves the ticket as ${resolutionLabel(as)}`} className={className}>
            {label}
        </TkBadge>
    );
}
