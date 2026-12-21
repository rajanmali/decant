import RingMark from "@/components/RingMark";

const SIZES = { small: 28, medium: 64, large: 120 } as const;

type Props = {
  size?: keyof typeof SIZES;
  // What is loading, for screen readers. "Loading" on its own is fine for a whole page.
  label?: string;
};

// The waiting state: the scent wheel draws itself in, a segment at a time, and clears again.
// It has a fixed size, so nothing moves when the real content replaces it. Under reduced
// motion the ring stays still and the word does the job. `large` fills the space of a section;
// `small` sits in a line of text.
export default function Loader({ size = "large", label = "Loading" }: Props) {
  const box = SIZES[size];
  return (
    <span
      role="status"
      className={`flex flex-col items-center justify-center gap-3 ${
        size === "large" ? "min-h-64 py-8" : size === "medium" ? "py-4" : "inline-flex align-middle"
      }`}
    >
      <RingMark size={box} loop />
      <span className={size === "small" ? "sr-only" : "text-muted text-sm"}>{label}…</span>
    </span>
  );
}
