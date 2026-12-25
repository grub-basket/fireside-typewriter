import { clamp } from "./desk/math.ts";
import { mechanisms } from "./desk/mechanisms.ts";
import { PAGE } from "./desk/page-width.ts";

export const choices = {
	desk: {
		fireplace: "Fireplace", rainyWindow: "Rainy window", charcoal: "Charcoal", walnut: "Walnut",
		oak: "Honey oak", felt: "Felt", linen: "Linen", leather: "Leather",
	},
	accent: {
		none: "None", sprig: "Botanical sprig", paperclip: "Paperclip", envelope: "Envelope",
		brassLamps: "Pair of bronze lamps", linenLamps: "Pair of linen lamps",
		candles: "Candles",
	},
	pageFit: { own: "Centered, at the size below", obsidian: "Same as Obsidian", full: "Full width" },
	paper: { ivory: "Ivory", cream: "Cream", white: "White" },
	texture: { classic: "Classic grain", smooth: "Smooth", laid: "Laid lines", cotton: "Cotton fibres" },
	border: { none: "None", botanical: "Botanical", ledger: "Ledger", artDeco: "Art Deco", celestial: "Celestial" },
	stamp: { none: "None", botanical: "Botanical", sunburst: "Sunburst" },
	mechanism: Object.fromEntries(Object.entries(mechanisms).map(([id, m]) => [id, m.label])),
	ink: { carbon: "Carbon", midnight: "Midnight blue", oxblood: "Oxblood" },
	font: {
		courierPrime: "Courier Prime", americanTypewriter: "American Typewriter", courierNew: "Courier New",
		menlo: "Menlo or Consolas", georgia: "Georgia", obsidian: "Your Obsidian text font",
	},
	keySound: {
		classic: "Classic (Hermes Precisa 305)", soft: "Soft (Hermes 3000)", royal: "Royal Quiet De Luxe",
		vintage: "Vintage (1930s manual)", portable: "Portable (Hermes Baby)", electric: "Electric (IBM Selectric II)",
	},
	ambient: {
		fire: "Fire", rain: "Rain", "rain-on-roof": "Rain on roof", ocean: "Ocean", train: "Train", "quiet-night": "Quiet night",
	},
} satisfies Record<string, Record<string, string>>;

export const defaults = {
	atDesk: false,
	desk: "fireplace",
	accent: "none",
	mechanism: "walnut",
	pageFit: "own",
	pageSize: PAGE.standard,
	paper: "ivory",
	texture: "classic",
	textureStrength: 0.7,
	border: "none",
	stamp: "botanical",
	curledPaper: true,
	wideMargins: true,
	font: "courierPrime",
	fontSize: 20,
	ink: "carbon",
	inkStrength: 0.88,
	wornInk: true,
	inkWear: 0.55,
	keySounds: true,
	keySound: "classic",
	keyVolume: 0.55,
	marginBell: true,
	ambient: "fire",
	ambientVolume: 0.25,
	matchAmbient: true,
	ambientOnEnter: true,
	night: false,
	lampBrightness: 0.85,
	lampWarmth: 0.55,
	focus: false,
	hideMachineInFocus: false,
};

export type DeskSettings = typeof defaults;

export const ranges: Partial<Record<keyof DeskSettings, [min: number, max: number]>> = {
	pageSize: [PAGE.min, PAGE.max], textureStrength: [0, 1], fontSize: [15, 28], inkStrength: [0.35, 1], inkWear: [0, 1],
	keyVolume: [0, 1], ambientVolume: [0, 1], lampBrightness: [0.25, 1], lampWarmth: [0, 1],
};

/** Saved data may be hand-edited or from another version: keep only values we can draw. */
export function normalizeSettings(source: unknown): DeskSettings {
	const saved = (typeof source === "object" && source !== null ? source : {}) as Record<string, unknown>;
	return Object.fromEntries(Object.entries(defaults).map(([key, fallback]) => {
		const value = saved[key];
		if (key in choices) {
			const options = choices[key as keyof typeof choices];
			return [key, typeof value === "string" && Object.hasOwn(options, value) ? value : fallback];
		}
		const range = ranges[key as keyof DeskSettings];
		if (range) return [key, typeof value === "number" && Number.isFinite(value) ? clamp(value, ...range) : fallback];
		return [key, typeof value === typeof fallback ? value : fallback];
	})) as DeskSettings;
}

/** Choosing a scene also chooses its sound, unless the user turned that off. */
export function ambientFor(desk: string): string | null {
	return desk === "fireplace" ? "fire" : desk === "rainyWindow" ? "rain" : null;
}
