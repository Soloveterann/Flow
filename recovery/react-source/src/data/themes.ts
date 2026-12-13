/** Theme catalogue recovered from the original bundled theme registry (ze). */
export const THEMES = [
  { id: "studio", name: "Studio", tagline: "Clean cubing workbench with smooth modern cards", defaultMode: "light" },
  { id: "pitch-obsidian", name: "Pitch Obsidian", tagline: "Stark gallery contrast with heavy type and acid lime", defaultMode: "dark" },
  { id: "retro-os", name: "Retro 90s OS", tagline: "Pixel desktop grid with rounded bevel windows", defaultMode: "light" },
  { id: "violet-brutalist", name: "Violet Brutalist", tagline: "Rounded electric violet pop-art with acid-lime CTAs", defaultMode: "light" },
  { id: "hardware", name: "Hardware Telemetry", tagline: "Machined instrument deck with Swiss vermilion rules", defaultMode: "dark" },
  { id: "crimson-velvet", name: "Crimson Velvet", tagline: "Luminous rose-crimson lounge with soft sculpted corners", defaultMode: "dark" },
  { id: "pixel-cabin", name: "Pixel Cabin", tagline: "Procedural pine woodland cabin behind frosted glass", defaultMode: "dark" },
  { id: "arctic-cobalt", name: "Arctic Cobalt", tagline: "Crisp glacial surfaces with deep sapphire accents", defaultMode: "dark" },
  { id: "matcha-paper", name: "Matcha Paper", tagline: "Calm stationery neutrals with soft sage green ink", defaultMode: "light" },
  { id: "solar-amber", name: "Solar Amber", tagline: "Warm brushed graphite lit by golden amber cues", defaultMode: "dark" },
  { id: "sakura-ink", name: "Sakura Ink", tagline: "Clean porcelain and plum paired with blossom rose", defaultMode: "dark" },
  { id: "nordic-slate", name: "Nordic Slate", tagline: "Muted polar fjord neutrals with calm frost teal", defaultMode: "dark" }
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];
