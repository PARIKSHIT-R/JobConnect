export function formatINR(num) {
  return "₹" + Number(num || 0).toLocaleString("en-IN");
}

export function formatDateShort(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

const COMPANY_PALETTES = [
  {
    grad: "linear-gradient(135deg, #0d9488, #14b8a6)",
    tint: "color-mix(in srgb, var(--teal-soft) 70%, var(--surface))",
  },
  {
    grad: "linear-gradient(135deg, #4f46e5, #8b5cf6)",
    tint: "color-mix(in srgb, var(--violet-soft) 70%, var(--surface))",
  },
  {
    grad: "linear-gradient(135deg, #ea580c, #ec4899)",
    tint: "color-mix(in srgb, var(--coral-soft) 70%, var(--surface))",
  },
  {
    grad: "linear-gradient(135deg, #0284c7, #2563eb)",
    tint: "color-mix(in srgb, var(--indigo-soft) 70%, var(--surface))",
  },
];

export function getCompanyStyle(name) {
  const clean = (name || "JC").trim();
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = clean.charCodeAt(i) + ((hash << 5) - hash);
  }
  return COMPANY_PALETTES[Math.abs(hash) % COMPANY_PALETTES.length];
}

export function getInitials(name) {
  return (name || "JC")
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
