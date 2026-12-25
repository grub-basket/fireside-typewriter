import { debounce, Notice, Plugin, type EventRef } from "obsidian";
import { releaseAssets } from "./asset-library.ts";
import { DeskManager } from "./desk/desk-manager.ts";
import { FullScreen } from "./desk/full-screen.ts";
import type { DeskAction, StageHost } from "./desk/stage.ts";
import { clearCanvasCache } from "./desk/textures.ts";
import { deskExtension, unusedEscape } from "./editor/extension.ts";
import type { Strike } from "./editor/strike.ts";
import { forgetFonts, unloadFonts } from "./fonts.ts";
import { FiresideSettingTab } from "./settings-tab.ts";
import { ambientFor, defaults, normalizeSettings, type DeskSettings } from "./settings.ts";
import { AmbientPlayer } from "./sound/ambient-player.ts";
import { KeySounds } from "./sound/key-sounds.ts";

export default class FiresideTypewriter extends Plugin implements StageHost {
	settings: DeskSettings = { ...defaults };
	private readonly keys = new KeySounds();
	private readonly ambient = new AmbientPlayer((error) => {
		this.desks.reflectControls();
		if (error) new Notice(error);
	});
	private readonly desks: DeskManager = new DeskManager(this.app, this);
	// Vim uses Escape to leave insert mode, so there it stays Vim's.
	private readonly fullScreen = new FullScreen(() => this.vimIsOn(), () => this.desks.reflectControls());
	private readonly save = debounce(() => void this.saveData(this.settings), 400);

	async onload(): Promise<void> {
		// Before any await, so the Options button appears right after installing.
		this.addSettingTab(new FiresideSettingTab(this.app, this));
		this.addRibbonIcon("flame-kindling", "Toggle typewriter desk", () => this.toggle("atDesk"));
		this.addCommand({ id: "toggle-desk", name: "Toggle the desk", callback: () => this.toggle("atDesk") });
		this.addDeskCommand("toggle-key-sounds", "Toggle key sounds", "keySounds");
		this.addDeskCommand("toggle-background-sound", "Toggle background sound", "ambient");
		this.addDeskCommand("toggle-night", "Toggle night writing", "night");
		this.addDeskCommand("toggle-focus", "Toggle focus on the page", "focus");
		this.addDeskCommand("bigger-page", "Make the page bigger", "bigger");
		this.addDeskCommand("smaller-page", "Make the page smaller", "smaller");
		this.addDeskCommand("toggle-full-screen", "Toggle full screen", "fullScreen");

		this.settings = normalizeSettings(await this.loadData());
		this.registerEditorExtension(unusedEscape(() => this.fullScreen.escape()));
		this.registerEditorExtension(deskExtension((view) => this.desks.stageFor(view)));
		const sync = () => this.syncDesks();
		this.registerEvent(this.app.workspace.on("layout-change", sync));
		this.registerEvent(this.app.workspace.on("active-leaf-change", sync));
		this.registerEvent(this.app.workspace.on("file-open", () => {
			sync();
			this.desks.noteOpened();
		}));
		const followObsidian = () => {
			if (this.settings.pageFit === "obsidian") this.desks.update(this.settings);
		};
		this.registerEvent(this.app.workspace.on("css-change", followObsidian));
		// Not in the public typings: one of Obsidian's own settings changed.
		this.registerEvent((this.app.vault as unknown as { on(name: "config-changed", run: () => void): EventRef }).on("config-changed", followObsidian));
		this.registerEvent(this.app.workspace.on("window-close", (win) => forgetFonts(win.doc)));
		this.app.workspace.onLayoutReady(() => {
			sync();
			if (this.settings.atDesk) this.keys.prepare(this.settings);
		});
	}

	onunload(): void {
		this.save.run();
		this.ambient.stop();
		this.keys.destroy();
		this.fullScreen.exit();
		this.desks.sync({ ...this.settings, atDesk: false });
		unloadFonts();
		clearCanvasCache();
		releaseAssets();
	}

	get ambientPlaying(): boolean {
		return this.ambient.active;
	}

	sound(strike: Strike | "bell"): void {
		this.keys.play(strike, this.settings);
	}

	get readableLineLength(): boolean {
		return this.obsidianSetting("readableLineLength") !== false;
	}

	isFullScreen(host: HTMLElement): boolean {
		return this.fullScreen.covers(host);
	}

	act(action: DeskAction, host: HTMLElement | null = this.desks.activeHost()): void {
		if (action === "leave") this.change({ atDesk: false });
		else if (action === "ambient") {
			if (this.ambient.active) this.ambient.stop();
			else this.playAmbient();
		} else if (action === "settings") this.openSettings();
		else if (action === "fullScreen") {
			if (host) this.fullScreen.toggle(host);
		} else if (action === "bigger" || action === "smaller") {
			const pageSize = host && this.desks.steppedSize(host, action === "bigger" ? 1 : -1);
			if (pageSize) this.change({ pageFit: "own", pageSize });
		} else this.toggle(action);
	}

	/** The one way settings change, whether from a button, a command or the settings page. */
	change(patch: Partial<DeskSettings>): void {
		const before = this.settings;
		const scene = patch.desk && before.matchAmbient ? ambientFor(patch.desk) : null;
		const next = this.settings = normalizeSettings({ ...before, ...(scene ? { ambient: scene } : {}), ...patch });
		this.save();
		if (next.atDesk !== before.atDesk) {
			this.syncDesks();
			if (!next.atDesk) this.ambient.stop();
			else if (next.ambientOnEnter) this.playAmbient();
		} else this.desks.update(next);
		if (next.atDesk) this.keys.prepare(next);
		if (this.ambient.active) {
			if (next.ambient !== before.ambient) this.playAmbient();
			this.ambient.setVolume(next.ambientVolume);
		}
	}

	private syncDesks(): void {
		this.desks.sync(this.settings);
		this.fullScreen.follow(this.desks.activeHost());
	}

	private vimIsOn(): boolean {
		return !!this.obsidianSetting("vimMode");
	}

	private obsidianSetting(key: string): unknown {
		// Not in the public typings.
		return (this.app.vault as unknown as { getConfig?(key: string): unknown }).getConfig?.(key);
	}

	private toggle(key: "atDesk" | "keySounds" | "night" | "focus"): void {
		this.change({ [key]: !this.settings[key] });
	}

	private playAmbient(): void {
		void this.ambient.play(this.settings.ambient, this.settings.ambientVolume);
	}

	private addDeskCommand(id: string, name: string, action: DeskAction): void {
		this.addCommand({
			id, name,
			checkCallback: (checking) => {
				if (!this.settings.atDesk) return false;
				if (!checking) this.act(action);
				return true;
			},
		});
	}

	private openSettings(): void {
		// Not in the public typings, but the usual way for a plugin to open its own page.
		const { setting } = this.app as unknown as { setting: { open(): void; openTabById(id: string): void } };
		setting.open();
		setting.openTabById(this.manifest.id);
	}
}
