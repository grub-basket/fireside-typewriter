import { PluginSettingTab, type App, type SettingDefinitionItem } from "obsidian";
import type FiresideTypewriter from "./main.ts";
import { PAGE } from "./desk/page-width.ts";
import { choices, defaults, ranges, type DeskSettings } from "./settings.ts";

type Key = keyof DeskSettings;

const toggle = (key: Key, name: string, desc?: string): SettingDefinitionItem<Key> =>
	({ name, desc, control: { type: "toggle", key, defaultValue: defaults[key] as boolean } });
const pick = (key: keyof typeof choices, name: string, desc?: string): SettingDefinitionItem<Key> =>
	({ name, desc, control: { type: "dropdown", key, options: choices[key], defaultValue: defaults[key] } });
const slide = (key: Key, name: string, desc?: string, step = 0.05): SettingDefinitionItem<Key> => {
	const [min, max] = ranges[key] ?? [0, 1];
	return { name, desc, control: { type: "slider", key, min, max, step, defaultValue: defaults[key] as number } };
};
const info = (name: string, desc: string): SettingDefinitionItem<Key> => ({ name, desc });

export class FiresideSettingTab extends PluginSettingTab {
	icon = "flame-kindling";

	constructor(app: App, private readonly owner: FiresideTypewriter) {
		super(app, owner);
	}

	getSettingDefinitions(): SettingDefinitionItem<Key>[] {
		const group = (heading: string, items: SettingDefinitionItem<Key>[]) => ({ type: "group", heading, items }) as SettingDefinitionItem<Key>;
		return [
			toggle("atDesk", "Write at the desk", "Puts paper, a carriage and a desk around every open note. Your notes stay ordinary Markdown."),
			group("Desk", [
				pick("desk", "Scene"),
				pick("accent", "Beside the paper", "Shown when there is enough room beside the page."),
				pick("mechanism", "Carriage"),
				toggle("night", "Night writing", "Darkens the page around the carriage lamp. You can also click the carriage."),
				slide("lampBrightness", "Lamp brightness"),
				slide("lampWarmth", "Lamp warmth"),
			]),
			group("Page size", [
				pick("pageFit", "Page width", "Same as Obsidian follows its Readable line length setting and your theme's line width. Full width leaves only a sliver of desk."),
				slide("pageSize", "Size", "How wide a centered page is, if the window has room. The buttons on the page change this too.", PAGE.step),
			]),
			group("Paper", [
				pick("paper", "Color"),
				pick("texture", "Texture"),
				slide("textureStrength", "Texture strength"),
				pick("border", "Decorated margins"),
				pick("stamp", "Pressed stamp"),
				toggle("curledPaper", "Curled top edge"),
				toggle("wideMargins", "Wide margins"),
			]),
			group("Type", [
				pick("font", "Typeface", "A typeface that isn't on your computer falls back to a similar one."),
				slide("fontSize", "Size", undefined, 1),
				pick("ink", "Ribbon ink"),
				slide("inkStrength", "Ink strength"),
				toggle("wornInk", "Uneven ink", "Prints some letters darker and some paler, like a used ribbon."),
				slide("inkWear", "Unevenness"),
			]),
			group("Sound", [
				toggle("keySounds", "Key sounds"),
				pick("keySound", "Typewriter"),
				slide("keyVolume", "Key volume"),
				toggle("marginBell", "Margin bell", "Rings when about eight characters still fit on the line."),
				pick("ambient", "Background sound"),
				slide("ambientVolume", "Background volume"),
				toggle("ambientOnEnter", "Play when you sit down", "Starts the background sound when you turn the desk on. It never starts by itself when Obsidian opens."),
				toggle("matchAmbient", "Match the scene", "Choosing the fireplace or the rainy window also picks its sound."),
			]),
			group("Focus", [
				toggle("focus", "Focus on the page", "Hides the scenery and margin art, and widens the paper."),
				toggle("hideMachineInFocus", "Hide the carriage in focus"),
			]),
			group("Help", [
				info("Commands", "Toggle the desk, Toggle key sounds, Toggle background sound, Toggle night writing, Toggle focus on the page, Make the page bigger, Make the page smaller, Toggle full screen. None has a hotkey until you set one in Hotkeys."),
				info("Full screen", "Use the button on the page or the command. Escape brings Obsidian back, except in Vim mode, where Escape stays with the editor."),
				info("Good to know", "Desktop only. Notes in the sidebars keep their normal look. Themes that restyle the editor heavily may show through. Reading view gets the paper without the carriage."),
				info("Credits", "The desk, pictures and sounds come from Inkrail by Aaryan Verma (MIT). This plugin is independent of it."),
				{ name: `Version ${this.owner.manifest.version}`, desc: "Report a problem or see what changed.", action: () => { window.open("https://github.com/grub-basket/fireside-typewriter"); } },
			]),
		];
	}

	getControlValue(key: string): unknown {
		return this.owner.settings[key as Key];
	}

	setControlValue(key: string, value: unknown): void {
		this.owner.change({ [key]: value });
	}
}
