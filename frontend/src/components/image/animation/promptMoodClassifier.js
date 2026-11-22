/**
 * Prompt-Responsive Semantic Mood Classifier
 *
 * Extracts visual theme, chromatic palette, particle dynamics, and shader colors
 * from the student's prompt in zero latency (< 0.1ms) without any external API calls.
 */

export const MOOD_THEMES = {
  cosmic: {
    id: 'cosmic',
    name: 'Cosmic & Deep Space',
    bgBase: '#020617', // Midnight Obsidian
    blobs: [
      { color: 'rgba(56, 189, 248, 0.45)', radius: 0.7 },  // Starlight Cyan
      { color: 'rgba(99, 102, 241, 0.40)', radius: 0.8 },  // Deep Indigo
      { color: 'rgba(168, 85, 247, 0.35)', radius: 0.65 }, // Galactic Violet
      { color: 'rgba(14, 165, 233, 0.50)', radius: 0.55 }, // Electric Blue
    ],
    coreGlow: 'rgba(186, 230, 253, 0.85)',                 // Lunar Core
    accentGlow: 'rgba(56, 189, 248, 0.60)',
    particleColor: 'rgba(224, 242, 254, 0.85)',
    shaderColors: ['#020617', '#0f172a', '#38bdf8', '#818cf8', '#c084fc', '#e0f2fe', '#0284c7'],
    particleCount: 42,
    speedFactor: 1.0,
  },

  divine: {
    id: 'divine',
    name: 'Divine & Celestial Aura',
    bgBase: '#060818', // Deep Celestial Void
    blobs: [
      { color: 'rgba(245, 158, 11, 0.45)', radius: 0.75 }, // Solar Gold
      { color: 'rgba(217, 119, 6, 0.38)', radius: 0.8 },   // Radiant Amber
      { color: 'rgba(99, 102, 241, 0.40)', radius: 0.65 }, // Sacred Indigo
      { color: 'rgba(251, 191, 36, 0.50)', radius: 0.55 }, // Warm Celestial Halo
    ],
    coreGlow: 'rgba(254, 243, 199, 0.90)',                 // Divine Radiance
    accentGlow: 'rgba(245, 158, 11, 0.65)',
    particleColor: 'rgba(253, 230, 138, 0.90)',
    shaderColors: ['#060818', '#1e1b4b', '#f59e0b', '#fbbf24', '#818cf8', '#fef3c7', '#d97706'],
    particleCount: 48,
    speedFactor: 0.9,
  },

  nature: {
    id: 'nature',
    name: 'Botanical & Elemental Nature',
    bgBase: '#021c16', // Forest Abyss
    blobs: [
      { color: 'rgba(16, 185, 129, 0.42)', radius: 0.75 }, // Emerald Canopy
      { color: 'rgba(13, 148, 136, 0.40)', radius: 0.8 },  // Deep Turquoise
      { color: 'rgba(5, 150, 105, 0.38)', radius: 0.65 },  // Lush Jade
      { color: 'rgba(45, 212, 191, 0.48)', radius: 0.55 }, // Sunlit Waterfall Spray
    ],
    coreGlow: 'rgba(209, 250, 229, 0.85)',                 // Bioluminescent Core
    accentGlow: 'rgba(16, 185, 129, 0.60)',
    particleColor: 'rgba(167, 243, 208, 0.85)',
    shaderColors: ['#021c16', '#064e3b', '#10b981', '#0d9488', '#2dd4bf', '#a7f3d0', '#047857'],
    particleCount: 38,
    speedFactor: 1.05,
  },

  architecture: {
    id: 'architecture',
    name: 'Architectural & Cyber Tech',
    bgBase: '#030712', // Obsidian Tech Dark
    blobs: [
      { color: 'rgba(6, 182, 212, 0.45)', radius: 0.7 },   // Cyber Cyan
      { color: 'rgba(59, 130, 246, 0.42)', radius: 0.75 }, // Blueprint Blue
      { color: 'rgba(99, 102, 241, 0.35)', radius: 0.6 },  // Matrix Indigo
      { color: 'rgba(147, 197, 253, 0.50)', radius: 0.5 }, // Glass Structural Light
    ],
    coreGlow: 'rgba(224, 242, 254, 0.90)',                 // Crystal Precision Core
    accentGlow: 'rgba(6, 182, 212, 0.60)',
    particleColor: 'rgba(186, 230, 253, 0.85)',
    shaderColors: ['#030712', '#0f172a', '#06b6d4', '#3b82f6', '#93c5fd', '#ffffff', '#0284c7'],
    particleCount: 35,
    speedFactor: 1.1,
  },

  portrait: {
    id: 'portrait',
    name: 'Cinematic Studio & Portrait',
    bgBase: '#0c0a09', // Velvet Studio
    blobs: [
      { color: 'rgba(217, 119, 6, 0.40)', radius: 0.75 },  // Key Warm Amber
      { color: 'rgba(244, 63, 94, 0.32)', radius: 0.7 },   // Soft Rose Gold Fill
      { color: 'rgba(120, 53, 15, 0.38)', radius: 0.8 },   // Warm Umber Rim
      { color: 'rgba(251, 146, 60, 0.45)', radius: 0.55 }, // Golden Hour Glow
    ],
    coreGlow: 'rgba(254, 215, 170, 0.88)',                 // Soft Bokeh Core
    accentGlow: 'rgba(244, 63, 94, 0.55)',
    particleColor: 'rgba(254, 215, 170, 0.85)',
    shaderColors: ['#0c0a09', '#292524', '#d97706', '#f43f5e', '#fb923c', '#fed7aa', '#b45309'],
    particleCount: 36,
    speedFactor: 0.85,
  },

  universal: {
    id: 'universal',
    name: 'Universal Academic AI',
    bgBase: '#030b1e', // UniPilot Deep Navy
    blobs: [
      { color: 'rgba(249, 115, 22, 0.42)', radius: 0.75 }, // Tangerine Energy
      { color: 'rgba(99, 102, 241, 0.42)', radius: 0.8 },  // Deep Cobalt
      { color: 'rgba(56, 189, 248, 0.36)', radius: 0.65 }, // Electric Blue
      { color: 'rgba(251, 146, 60, 0.48)', radius: 0.55 }, // Warm Amber Highlight
    ],
    coreGlow: 'rgba(254, 215, 170, 0.90)',                 // AI Core
    accentGlow: 'rgba(249, 115, 22, 0.65)',
    particleColor: 'rgba(254, 243, 199, 0.85)',
    shaderColors: ['#030b1e', '#172554', '#f97316', '#6366f1', '#38bdf8', '#fed7aa', '#c2410c'],
    particleCount: 40,
    speedFactor: 1.0,
  },
};

const KEYWORD_RULES = [
  {
    theme: 'portrait',
    patterns: [
      /\b(person|portrait|woman|women|man|men|face|faces|character|characters|studio|fashion|model|models|eyes|human|girl|boy|close-up|photograph|expression)\b/i
    ],
  },
  {
    theme: 'cosmic',
    patterns: [
      /\b(moon|space|galaxy|galaxies|star|stars|cosmic|nebula|nebulae|astronaut|planet|planets|alien|lunar|orbit|comet|asteroid|telescope|supernova|cosmos|interstellar|milky\s+way|outer\s+space|satellite|jupiter|mars|saturn)\b/i
    ],
  },
  {
    theme: 'divine',
    patterns: [
      /\b(god|gods|goddess|vishnu|shiva|divine|celestial|temple|temples|angel|angels|holy|mythology|mythological|sacred|gold|golden|deity|deities|krishna|ganesh|ganesha|worship|spiritual|heaven|seraphim|adishesha|prayer)\b/i
    ],
  },
  {
    theme: 'nature',
    patterns: [
      /\b(forest|forests|waterfall|waterfalls|nature|mountain|mountains|river|rivers|tree|trees|garden|gardens|flower|flowers|ocean|sea|landscape|jungle|wildlife|flora|autumn|foliage|meadow|rain|lake|woodland|sunrise|sunset|beach|creek|greenery|botanical|valley)\b/i
    ],
  },
  {
    theme: 'architecture',
    patterns: [
      /\b(library|building|buildings|architecture|architectural|modern|sustainable|city|cyberpunk|quantum|circuit|circuits|robot|robots|sci-fi|futuristic|skyscraper|skyscrapers|structure|blueprint|interior|concrete|glass\s+facade|processor|server|hologram|holographic|matrix|laboratory)\b/i
    ],
  },
];

/**
 * Classifies a user prompt into a visual mood configuration in < 0.1ms using word-boundary regex.
 * @param {string} promptText
 * @returns {typeof MOOD_THEMES.universal}
 */
export function classifyPromptMood(promptText) {
  if (!promptText || typeof promptText !== 'string' || promptText.trim().length === 0) {
    return MOOD_THEMES.universal;
  }

  for (const rule of KEYWORD_RULES) {
    for (const pattern of rule.patterns) {
      if (pattern.test(promptText)) {
        return MOOD_THEMES[rule.theme];
      }
    }
  }

  return MOOD_THEMES.universal;
}

export default classifyPromptMood;
