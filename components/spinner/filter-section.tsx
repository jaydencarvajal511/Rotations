"use client";

import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

/** One collapsible filter row: its name and current setting, expanding in place. */
export function FilterSection({ title, summary, children }: { title: string; summary: string; children: ReactNode }) {
  return (
    <Collapsible>
      <CollapsibleTrigger className="flex w-full items-center gap-3 p-4 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&[data-panel-open]>svg]:rotate-180">
        <span className="font-medium">{title}</span>
        <span className="ml-auto truncate text-sm text-muted-foreground">{summary}</span>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform" />
      </CollapsibleTrigger>
      <CollapsibleContent className="px-4 pb-4">{children}</CollapsibleContent>
    </Collapsible>
  );
}

export function CheckboxRow({
  label,
  count,
  checked,
  onCheckedChange,
}: {
  label: string;
  count?: number;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm">
      <Checkbox checked={checked} onCheckedChange={onCheckedChange} className="size-5" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count !== undefined ? (
        <span aria-hidden className="text-xs text-muted-foreground tabular-nums">
          {count}
        </span>
      ) : null}
    </label>
  );
}

/** "All (8)", "3 of 8", or "None". */
export function selectionSummary(selected: number, total: number): string {
  if (selected === total) return `All (${total})`;
  if (selected === 0) return "None";
  return `${selected} of ${total}`;
}
