import { SegmentOption } from "@/components/SegmentedControl";
import { Focus } from "@/lib/api";

export const FOCUS_OPTIONS: SegmentOption<Focus>[] = [
  { value: "low", label: "Low", color: "var(--focus-low)" },
  { value: "medium", label: "Medium", color: "var(--focus-medium)" },
  { value: "deep", label: "Deep", color: "var(--focus-deep)" },
];
