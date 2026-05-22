export function formatINR(n: number | null | undefined) {
  if (!n) return "—";
  if (n >= 10_000_000) return `₹${(n / 10_000_000).toFixed(2)} Cr`;
  if (n >= 100_000) return `₹${(n / 100_000).toFixed(2)} L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(0)}k`;
  return `₹${n}`;
}

export function formatRange(min: number, max: number) {
  if (!min && !max) return "—";
  if (min === max || !min) return formatINR(max);
  return `${formatINR(min)} – ${formatINR(max)}`;
}
