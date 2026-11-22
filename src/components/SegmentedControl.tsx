"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export type SegmentOption<Value extends string> = {
  value: Value;
  label: string;
  // Shown as a dot and used for the selected outline; options without one use the theme colour.
  color?: string;
};

// Each segment sets --level to its own colour. Labels wrap rather than spill out on narrow screens.
const SEGMENT_CLASSES =
  "h-auto min-h-8 min-w-0 flex-1 shrink rounded-md py-1 leading-tight whitespace-normal text-muted-foreground hover:bg-background/60 data-[state=on]:bg-background data-[state=on]:font-medium data-[state=on]:text-(--level) data-[state=on]:shadow-sm data-[state=on]:ring-1 data-[state=on]:ring-(--level)/40 data-[state=on]:hover:bg-background data-[state=on]:hover:text-(--level)";

export function SegmentedControl<Value extends string>({
  labelId,
  options,
  value,
  onChange,
}: {
  labelId: string;
  options: SegmentOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
}) {
  return (
    <ToggleGroup
      aria-labelledby={labelId}
      className="w-full rounded-lg bg-muted p-1"
      type="single"
      spacing={1}
      value={value}
      onValueChange={(newValue) => {
        // Radix sends an empty value when the selected button is clicked again.
        if (newValue) onChange(newValue as Value);
      }}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          className={SEGMENT_CLASSES}
          style={{ "--level": option.color ?? "var(--primary)" } as React.CSSProperties}
          value={option.value}
        >
          {option.color && <span className="size-2 rounded-full bg-(--level)" />}
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
