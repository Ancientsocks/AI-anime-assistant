export type CharacterGender = "male" | "female" | "non-binary";
export type Mode = "default" | "miku";

export interface ColorPalette {
  primary: string;
  secondary: string;
  accent: string;
}

export interface CharacterPools {
  hairColorPool: readonly string[];
  hairStylePool: readonly string[];
  eyeColorPool: readonly string[];
  outfitPool: readonly string[];
}

export interface CharacterVariant extends Partial<CharacterPools> {
  accessories?: readonly string[];
  hairGradient?: readonly [string, string];
}

/** A mode preset can partially override shared pools and specialize genders. */
export interface ModePreset extends Partial<CharacterPools> {
  accessories?: readonly string[];
  colorPalette?: ColorPalette;
  variants?: Partial<Record<CharacterGender, CharacterVariant>>;
}

export interface Character {
  name: string;
  gender: CharacterGender;
  age: number;
  hairStyle: string;
  hairColor: string;
  eyeColor: string;
  outfit: string;
  personalityTraits: string[];
  backstory: string;
  mode?: Mode;
  accessories?: string[];
  colorPalette?: ColorPalette;
  hairGradient?: readonly [string, string];
}

const CHARACTER_OPTIONS: Record<CharacterGender, CharacterPools> = {
  male: {
    hairColorPool: ["#26334a", "#704238", "#d9a441"],
    hairStylePool: ["messy layers", "short undercut", "spiky crop", "soft side part"],
    eyeColorPool: ["#4c83c3", "#5a9a69", "#b87942"],
    outfitPool: ["academy uniform", "layered streetwear", "traveler's jacket", "casual hoodie"],
  },
  female: {
    hairColorPool: ["#26334a", "#bd6687", "#d9a441"],
    hairStylePool: ["long twin tails", "wavy bob", "high ponytail", "flowing straight hair"],
    eyeColorPool: ["#4c83c3", "#5a9a69", "#a46abe"],
    outfitPool: ["sailor-inspired uniform", "floral dress", "city fashion jacket", "fantasy mage robes"],
  },
  "non-binary": {
    hairColorPool: ["#26334a", "#58a69a", "#bd6687"],
    hairStylePool: ["asymmetrical undercut", "shoulder-length curls", "shaggy wolf cut", "braided half-up style"],
    eyeColorPool: ["#469a9a", "#a46abe", "#4c83c3"],
    outfitPool: ["androgynous techwear", "layered artist's clothes", "celestial traveler's coat", "bold streetwear"],
  },
};

const DEFAULT_COLOR_PALETTE: ColorPalette = {
  primary: "#5668b2",
  secondary: "#eef1ff",
  accent: "#d45d94",
};

/** Add new modes here and extend Mode when adding a new preset. */
export const MODE_PRESETS: Partial<Record<Mode, ModePreset>> = {};

export const MIKU_PRESET: ModePreset = {
  hairColorPool: ["#39d8d0", "#18c8c4"],
  hairStylePool: ["long twin-tails", "long twin-tails with flowing bangs"],
  eyeColorPool: ["#28bfc9", "#36aee0"],
  outfitPool: ["futuristic idol techwear", "neon stage techwear"],
  accessories: ["headset", "hair clips"],
  colorPalette: {
    primary: "#087f91",
    secondary: "#e5fbfa",
    accent: "#ed65b8",
  },
  variants: {
    male: {
      hairStylePool: ["short teal spikes", "spiky teal crop"],
      hairColorPool: ["#29c8c5", "#16b9c1"],
      outfitPool: ["teal techwear jacket"],
      accessories: ["headphones"],
    },
    female: {
      hairStylePool: ["long twin-tails"],
      outfitPool: ["futuristic idol stage outfit"],
      accessories: ["hair clips"],
    },
    "non-binary": {
      hairStylePool: ["asymmetrical teal-to-pink gradient undercut"],
      hairColorPool: ["teal-to-pink gradient"],
      outfitPool: ["mixed techwear and idol stage outfit"],
      accessories: ["headset", "hair clips"],
      hairGradient: ["#31d6ce", "#f06ab7"],
    },
  },
};

MODE_PRESETS.miku = MIKU_PRESET;

const PERSONALITY_TRAITS = [
  "curious",
  "kind-hearted",
  "quick-witted",
  "determined",
  "playful",
  "thoughtful",
  "brave",
  "easygoing",
] as const;
const GIVEN_NAMES: Record<CharacterGender, readonly string[]> = {
  male: ["Ren", "Haru", "Sora", "Kaito"],
  female: ["Aiko", "Mei", "Yuna", "Hana"],
  "non-binary": ["Rin", "Akira", "Nao", "Hikari"],
};

function choose<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function resolvePool<T>(
  preferred: readonly T[] | undefined,
  fallback: readonly T[],
): readonly T[] {
  return preferred?.length ? preferred : fallback;
}

function chooseTraits(): string[] {
  const shuffled = [...PERSONALITY_TRAITS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 3);
}

/**
 * Creates a character by layering gender defaults, a mode preset, then its
 * gender variant. Missing or empty pools fall back to the gender defaults.
 */
export function createCharacter(gender: CharacterGender, mode: Mode = "default"): Character {
  const defaults = CHARACTER_OPTIONS[gender];
  if (!defaults) {
    throw new Error(`Unsupported character gender: ${String(gender)}`);
  }

  const preset = MODE_PRESETS[mode];
  if (mode !== "default" && !preset) {
    throw new Error(`No preset is registered for mode: ${String(mode)}`);
  }
  const variant = preset?.variants?.[gender];
  const hairColorPool = resolvePool(
    variant?.hairColorPool,
    resolvePool(preset?.hairColorPool, defaults.hairColorPool),
  );
  const hairStylePool = resolvePool(
    variant?.hairStylePool,
    resolvePool(preset?.hairStylePool, defaults.hairStylePool),
  );
  const eyeColorPool = resolvePool(
    variant?.eyeColorPool,
    resolvePool(preset?.eyeColorPool, defaults.eyeColorPool),
  );
  const outfitPool = resolvePool(
    variant?.outfitPool,
    resolvePool(preset?.outfitPool, defaults.outfitPool),
  );
  const name = choose(GIVEN_NAMES[gender]);
  const traitList = chooseTraits();
  const hairGradient = variant?.hairGradient;

  return {
    name,
    gender,
    age: 16 + Math.floor(Math.random() * 15),
    hairStyle: choose(hairStylePool),
    hairColor: hairGradient ? "teal-to-pink gradient" : choose(hairColorPool),
    eyeColor: choose(eyeColorPool),
    outfit: choose(outfitPool),
    personalityTraits: traitList,
    mode,
    accessories: [...(variant?.accessories ?? preset?.accessories ?? [])],
    colorPalette: preset?.colorPalette ?? DEFAULT_COLOR_PALETTE,
    hairGradient,
    backstory:
      gender === "non-binary"
        ? `${name} is a curious young mapmaker who follows forgotten star paths. They hope to chart a route to a mythical city.`
        : `${name} is a ${traitList[0]} traveler who left home to discover what lies beyond the familiar hills.`,
  };
}

/** Example characters demonstrating each supported gender. */
export const SAMPLE_CHARACTERS: readonly Character[] = [
  {
    name: "Kaito",
    gender: "male",
    age: 18,
    hairStyle: "messy layers",
    hairColor: "#26334a",
    eyeColor: "#4c83c3",
    outfit: "traveler's jacket",
    personalityTraits: ["brave", "thoughtful", "determined"],
    backstory: "Kaito left his seaside hometown to become a courier between distant islands.",
  },
  {
    name: "Yuna",
    gender: "female",
    age: 17,
    hairStyle: "long twin tails",
    hairColor: "#bd6687",
    eyeColor: "#5a9a69",
    outfit: "fantasy mage robes",
    personalityTraits: ["curious", "playful", "kind-hearted"],
    backstory: "Yuna studies little-known spells and shares her discoveries with anyone who asks.",
  },
  {
    name: "Rin",
    gender: "non-binary",
    age: 19,
    hairStyle: "asymmetrical undercut",
    hairColor: "#58a69a",
    eyeColor: "#a46abe",
    outfit: "celestial traveler's coat",
    personalityTraits: ["quick-witted", "curious", "easygoing"],
    backstory: "Rin is a stargazing mechanic who repairs airships between floating cities. They dream of building a ship that can reach the moon.",
  },
];

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function safeColor(value: string, fallback: string): string {
  return /^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i.test(value) ||
    /^[a-z]{3,20}$/i.test(value)
    ? value
    : fallback;
}

let nextAvatarId = 0;

function renderAvatar(character: Character): string {
  const avatarId = nextAvatarId++;
  const primary = safeColor(character.colorPalette?.primary ?? "", DEFAULT_COLOR_PALETTE.primary);
  const secondary = safeColor(character.colorPalette?.secondary ?? "", DEFAULT_COLOR_PALETTE.secondary);
  const accent = safeColor(character.colorPalette?.accent ?? "", DEFAULT_COLOR_PALETTE.accent);
  const hair = character.hairGradient
    ? `url(#character-hair-${avatarId})`
    : safeColor(character.hairColor, "#26334a");
  const eyes = safeColor(character.eyeColor, "#4c83c3");
  const gradient = character.hairGradient
    ? `<defs>
        <linearGradient id="character-hair-${avatarId}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${safeColor(character.hairGradient[0], "#31d6ce")}"/>
          <stop offset="100%" stop-color="${safeColor(character.hairGradient[1], "#f06ab7")}"/>
        </linearGradient>
      </defs>`
    : "";

  return `<svg class="character-avatar" viewBox="0 0 120 120" role="img" aria-label="${escapeHtml(character.name)} anime avatar">
    ${gradient}
    <circle cx="60" cy="60" r="57" fill="${secondary}" stroke="${primary}" stroke-width="2"/>
    <path d="M25 57c0-25 13-39 35-39s35 14 35 39v20H25z" fill="${hair}"/>
    <ellipse cx="60" cy="67" rx="27" ry="34" fill="#f3c9a9"/>
    <path d="M32 57c8-4 12-15 13-24 10 10 25 14 43 12l1 18c-6-4-10-9-13-15-9 9-24 13-43 9z" fill="${hair}"/>
    <ellipse cx="49" cy="67" rx="3.5" ry="5" fill="${eyes}"/>
    <ellipse cx="71" cy="67" rx="3.5" ry="5" fill="${eyes}"/>
    <circle cx="33" cy="49" r="4" fill="${accent}"/>
    <circle cx="87" cy="49" r="4" fill="${accent}"/>
    <path d="M53 84q7 5 14 0" fill="none" stroke="#985e62" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
}

/**
 * Renders a self-contained HTML card. Text and colors are escaped or validated
 * so character values cannot inject markup or SVG attributes.
 */
export function renderCharacterCard(character: Character): string {
  const palette = character.colorPalette ?? DEFAULT_COLOR_PALETTE;
  const primary = safeColor(palette.primary, DEFAULT_COLOR_PALETTE.primary);
  const secondary = safeColor(palette.secondary, DEFAULT_COLOR_PALETTE.secondary);
  const accent = safeColor(palette.accent, DEFAULT_COLOR_PALETTE.accent);
  const traits = character.personalityTraits
    .map((trait) => `<li>${escapeHtml(trait)}</li>`)
    .join("");
  const accessories = character.accessories?.length
    ? `<p><strong>Accessories:</strong> ${character.accessories.map(escapeHtml).join(", ")}</p>`
    : "";
  const modeBadge =
    character.mode === "miku"
      ? `<span class="character-mode-badge" style="background-color: ${accent}; color: #172033;">Miku Mode</span>`
      : "";

  return `<article class="character-card" style="border: 2px solid ${primary}; background-color: ${secondary}; color: #172033; border-radius: 1rem; padding: 1rem;">
    ${modeBadge}
    ${renderAvatar(character)}
    <div class="character-details">
      <h2>${escapeHtml(character.name)}</h2>
      <p class="character-meta">${escapeHtml(character.gender)} · age ${escapeHtml(String(character.age))}</p>
      <p><strong>Hair:</strong> ${escapeHtml(character.hairStyle)}, ${escapeHtml(character.hairColor)}</p>
      <p><strong>Eyes:</strong> ${escapeHtml(character.eyeColor)}</p>
      <p><strong>Outfit:</strong> ${escapeHtml(character.outfit)}</p>
      ${accessories}
      <p><strong>Personality</strong></p>
      <ul>${traits}</ul>
      <p>${escapeHtml(character.backstory)}</p>
    </div>
  </article>`;
}

/** Switches between the standard character style and Miku mode. */
export function toggleMode(mode: Mode): Mode {
  return mode === "miku" ? "default" : "miku";
}

/**
 * Mounts an accessible mode switch and regenerates the selected gender cards
 * whenever the mode changes.
 */
export function mountCharacterCreator(
  container: HTMLElement,
  genders: readonly CharacterGender[] = ["male", "female", "non-binary"],
): void {
  let mode: Mode = "default";
  const controls = document.createElement("div");
  const label = document.createElement("label");
  const checkbox = document.createElement("input");
  const labelText = document.createElement("span");
  const cards = document.createElement("div");

  controls.className = "character-creator-controls";
  label.className = "character-mode-toggle";
  checkbox.type = "checkbox";
  checkbox.setAttribute("aria-label", "Miku mode");
  labelText.textContent = "Miku Mode";
  label.append(checkbox, labelText);
  cards.className = "character-grid";

  const renderCards = () => {
    cards.innerHTML = genders
      .map((gender) => renderCharacterCard(createCharacter(gender, mode)))
      .join("");
  };

  checkbox.addEventListener("change", () => {
    mode = toggleMode(mode);
    checkbox.checked = mode === "miku";
    renderCards();
  });

  controls.append(label);
  container.replaceChildren(controls, cards);
  renderCards();
}
