// The drawing order and lighting follow Inkrail (MIT, (c) 2026 Aaryan Verma).
// Inkrail puts its own editor on the paper; here Obsidian's editor stays where
// it is, between a layer drawn behind it and a layer drawn in front of it.
import { EditorView } from "@codemirror/view";
import { setIcon, type MarkdownView } from "obsidian";
import { assetUrl, type AssetName } from "../asset-library.ts";
import type { EditorDesk } from "../editor/extension.ts";
import { crossesBell, type Strike } from "../editor/strike.ts";
import type { DeskSettings } from "../settings.ts";
import { candleArt, capsuleArt, deskAccentArt, embossArt, marginArt } from "./art.ts";
import {
	capsuleLight, carriageX, deskGeometry, desktopLight, lightRGB, LINE_CLEARANCE, paperEdgeLight, paperOutline,
	type DeskGeometry,
} from "./geometry.ts";
import { mechanisms } from "./mechanisms.ts";
import { pageMargins, paperForLine, paperForSize, steppedSize } from "./page-width.ts";
import { mountDeskScene, type DeskScene } from "./scene.ts";
import { setSvg } from "./svg.ts";
import { cachedMask, coloredMask, drawPair, mask, paintMaterial, setupCanvas, textureTile } from "./textures.ts";

export type DeskAction = "keySounds" | "ambient" | "night" | "smaller" | "bigger" | "focus" | "fullScreen" | "settings" | "leave";

export interface StageHost {
	readonly ambientPlaying: boolean;
	/** Obsidian's own setting for a centered column instead of full width. */
	readonly readableLineLength: boolean;
	isFullScreen(host: HTMLElement): boolean;
	/** @param host the desk whose button was used */
	act(action: DeskAction, host?: HTMLElement): void;
	sound(strike: Strike | "bell"): void;
}

const paperColors: Record<string, string> = { ivory: "#eeecd9", cream: "#e5d7b7", white: "#f3f1e9" };
const inkColors: Record<string, string> = { carbon: "41 43 38", midnight: "33 61 87", oxblood: "89 31 36" };
const fonts: Record<string, string> = {
	courierPrime: '"Fireside Courier Prime", "Courier New", monospace',
	americanTypewriter: '"American Typewriter", Rockwell, "Bookman Old Style", Georgia, serif',
	courierNew: '"Courier New", "Liberation Mono", monospace',
	menlo: 'Menlo, Consolas, "Liberation Mono", monospace',
	georgia: 'Georgia, "Liberation Serif", serif',
	obsidian: "var(--font-text)",
};
const buttons: [DeskAction, string, string][] = [
	["keySounds", "volume-2", "Key sounds"],
	["ambient", "music", "Background sound"],
	["night", "moon", "Night writing"],
	["smaller", "fold-horizontal", "Smaller page"],
	["bigger", "unfold-horizontal", "Bigger page"],
	["focus", "focus", "Focus on the page"],
	["fullScreen", "maximize", "Full screen"],
	["settings", "sliders-horizontal", "Typewriter settings"],
	["leave", "log-out", "Leave the desk"],
];
let candlesDrawn = 0;
/** Room for the curled edge above the first line of a long note. */
const TOP_CLEARANCE = 56;
const EDGE_WIDTH = 42;
const STAMP = { size: 96, inset: 77 };

/** A hidden tab can't scroll, so its place is restored the first time it is shown. */
function restoreScroll(view: MarkdownView, line: number): void {
	const host = view.contentEl, file = view.file;
	if (host.isShown()) return view.currentMode.applyScroll(line);
	const shown = new (host.win as Window & typeof globalThis).ResizeObserver(() => {
		if (host.isConnected && !host.isShown()) return;
		shown.disconnect();
		if (host.isConnected && view.file === file) view.currentMode.applyScroll(line);
	});
	shown.observe(host);
}

export class DeskStage implements EditorDesk {
	private readonly host: HTMLElement;
	private readonly back: HTMLElement;
	private readonly front: HTMLElement;
	private readonly table: HTMLElement;
	/** As wide as the current theme makes a readable line. */
	private readonly ruler: HTMLElement;
	private readonly material: HTMLCanvasElement;
	private readonly pools: HTMLCanvasElement;
	private readonly edge: HTMLCanvasElement;
	private readonly beam: HTMLCanvasElement;
	private readonly veil: HTMLCanvasElement;
	private readonly lamps: { root: HTMLElement; body: HTMLImageElement; glow: HTMLElement; foot: HTMLElement }[];
	private readonly candles: HTMLElement[];
	private readonly accent: SVGSVGElement;
	private readonly border: SVGSVGElement;
	private readonly stamp: SVGSVGElement;
	private readonly lip: SVGPathElement;
	private readonly rail: HTMLElement;
	private readonly carriage: HTMLButtonElement;
	private readonly carriageArt: SVGSVGElement;
	private readonly controls = new Map<DeskAction, HTMLButtonElement>();
	private readonly observer: ResizeObserver;
	/** A note's text loads after its pane: hold the start in place until the writer moves. */
	private opening = true;
	/** Moves waiting to be measured. Several can land in one frame. */
	private pending: { follow: boolean; strike: Strike | null } = { follow: false, strike: null };
	/** Where the caret was before the page changed, until the text has settled. */
	private heldCaret: { from: "carriage" | "top"; distance: number } | null = null;
	private holdFrames = 0;
	/** The line at the top while last visible: a hidden tab can't be asked. */
	private topLine = 0;

	private geometry!: DeskGeometry;
	private scene: DeskScene | null = null;
	private edgeMask: HTMLCanvasElement | null = null;
	private lampColor = "";
	/** What each layer was last drawn for, so only changed layers are redrawn. */
	private drawn: Record<string, string> = {};
	private caret: { x: number; y: number } | null = null;
	private caretX = 0;
	private frame = 0;
	private strikeTimer = 0;
	/** Where the note started at the last layout, to keep the reader's place when it moves. */
	private laidOutStart = 0;
	private destroyed = false;

	constructor(private readonly view: MarkdownView, private readonly owner: StageHost, private settings: DeskSettings) {
		const host = this.host = view.contentEl;
		const line = view.currentMode.getScroll();
		this.back = createDiv({ cls: "fst-back", attr: { "aria-hidden": "true" } });
		this.table = this.back.createDiv("fst-table");
		this.ruler = this.back.createDiv("fst-ruler");
		this.material = this.table.createEl("canvas", "fst-material");
		this.pools = this.table.createEl("canvas", "fst-pools");
		this.lamps = ["left", "right"].map((side) => {
			const foot = this.table.createDiv(`fst-foot fst-foot-${side}`);
			const root = this.table.createDiv(`fst-lamp fst-lamp-${side}`);
			return { root, foot, body: root.createEl("img", { attr: { alt: "", draggable: "false" } }), glow: root.createDiv("fst-lamp-glow") };
		});
		this.candles = ["left", "right"].map((side) => {
			const root = this.table.createDiv(`fst-candles fst-candles-${side} fst-hidden`);
			root.createDiv("fst-candle-glow");
			setSvg(root.createSvg("svg", { attr: { viewBox: "0 0 160 270" } }), candleArt(`fst-candles-${++candlesDrawn}`));
			return root;
		});
		this.accent = this.table.createSvg("svg", { cls: "fst-accent", attr: { viewBox: "-63 -103 126 206" } });

		const paper = this.back.createDiv("fst-paper");
		const sheet = paper.createDiv("fst-sheet");
		sheet.createDiv("fst-grain");
		sheet.createDiv("fst-curl");
		this.lip = sheet.createSvg("svg", "fst-lip").createSvg("path");
		this.stamp = sheet.createSvg("svg", { cls: "fst-stamp", attr: { viewBox: "0 0 96 96" } });
		this.edge = sheet.createEl("canvas", "fst-edge-light");
		this.beam = sheet.createEl("canvas", "fst-beam");
		this.border = sheet.createSvg("svg", "fst-border");

		this.front = createDiv("fst-front");
		this.veil = this.front.createEl("canvas", { cls: "fst-veil", attr: { "aria-hidden": "true" } });
		this.rail = this.front.createDiv({ cls: "fst-rail", attr: { "aria-hidden": "true" } });
		this.rail.createDiv("fst-rail-end");
		this.rail.createDiv("fst-margin-stops");
		this.rail.createDiv("fst-rail-end");
		this.carriage = this.front.createEl("button", { cls: "fst-carriage", attr: { type: "button", "aria-label": "Night writing" } });
		this.carriage.createDiv("fst-hammer");
		this.carriageArt = this.carriage.createDiv("fst-housing").createSvg("svg", { cls: "fst-carriage-art", attr: { viewBox: "0 0 110 46" } });
		this.carriage.createDiv("fst-emitter");
		this.bindButton(this.carriage, "night");
		const bar = this.front.createDiv({ cls: "fst-controls", attr: { role: "toolbar", "aria-label": "Typewriter" } });
		for (const [action, icon, label] of buttons) {
			const button = bar.createEl("button", { cls: "fst-control clickable-icon", attr: { type: "button", "aria-label": label } });
			setIcon(button, icon);
			this.bindButton(button, action);
			this.controls.set(action, button);
		}

		host.addClass("fst-host");
		host.prepend(this.back);
		host.append(this.front);
		host.addEventListener("scroll", this.schedule, { capture: true, passive: true });
		for (const event of ["wheel", "pointerdown", "keydown"] as const) host.addEventListener(event, this.opened, { capture: true, passive: true });
		this.observer = new (host.win as Window & typeof globalThis).ResizeObserver((entries) => {
			if (entries.some((entry) => entry.target === host)) this.layout();
			if (this.opening) this.settle();
		});
		this.observer.observe(host);
		const note = host.querySelector(":scope > .markdown-source-view .cm-sizer");
		if (note) this.observer.observe(note);
		this.update(settings);
		if (line > 0) view.currentMode.applyScroll(line);
		this.settle();
	}

	get wornInk(): boolean {
		return this.settings.wornInk && this.settings.inkWear > 0;
	}

	/** Skip the blank paper above a note. A note opened further down, at a heading or search result, stays there. */
	open(): void {
		this.opening = true;
		this.heldCaret = null;
		this.settle();
	}

	private settle(): void {
		const scroller = this.scroller;
		if (!scroller) return;
		const atTop = this.view.currentMode.getScroll() < 1;
		scroller.scrollTop = atTop ? this.start : Math.max(scroller.scrollTop, this.start);
		this.schedule();
	}

	update(settings: DeskSettings): void {
		// Before anything below, such as new margins, wraps the lines again.
		if (this.geometry) this.holdCaret();
		this.settings = settings;
		const margins = pageMargins(settings.wideMargins);
		const mechanism = mechanisms[settings.mechanism];
		this.lampColor = `rgb(${lightRGB(settings.lampWarmth).map((channel) => Math.round(channel * 255)).join(" ")})`;
		this.host.setCssProps({
			"--fst-paper": paperColors[settings.paper],
			"--fst-ink": inkColors[settings.ink],
			"--fst-ink-strength": String(settings.inkStrength),
			"--fst-wear": String(settings.inkWear),
			"--fst-font": fonts[settings.font],
			"--fst-font-size": `${settings.fontSize}px`,
			"--fst-margins": `min(${margins.px}px, ${margins.percent}%)`,
			"--fst-carriage-fill": `linear-gradient(${mechanism.colors.join(",")})`,
			"--fst-carriage-radius": `${mechanism.radius}px`,
			"--fst-trim": mechanism.trim,
			"--fst-lamp-color": this.lampColor,
			"--fst-lamp-alpha": String(0.55 + settings.lampBrightness * 0.45),
			"--fst-lamp-brightness": String(settings.lampBrightness),
		});
		this.host.dataset.fstNight = String(settings.night);
		this.host.dataset.fstCurled = String(settings.curledPaper);
		this.rail.dataset.finish = mechanism.rail;
		this.carriage.setAttribute("aria-pressed", String(settings.night));
		this.once("carriage", `${settings.mechanism}:${settings.night}`, () => setSvg(this.carriageArt, capsuleArt(settings.mechanism, mechanism.trim, settings.night)));
		this.once("stamp", settings.stamp, () => setSvg(this.stamp, embossArt(settings.stamp)));
		this.paintGrain();
		this.reflectControls();
		this.layout();
	}

	reflectControls(): void {
		const { keySounds, night, focus } = this.settings;
		for (const [action, on] of Object.entries({ keySounds, night, focus, ambient: this.owner.ambientPlaying, fullScreen: this.owner.isFullScreen(this.host) })) {
			this.controls.get(action as DeskAction)?.setAttribute("aria-pressed", String(on));
		}
	}

	steppedSize(direction: 1 | -1): number | null {
		const { paperWidth, widestPaper } = this.geometry;
		return steppedSize(paperWidth, widestPaper, this.settings.focus, direction);
	}

	caretMoved(view: EditorView, move: { follow: boolean; strike: Strike | null }): void {
		if (move.strike) {
			this.owner.sound(move.strike);
			this.strikeHammer();
		}
		if (move.follow) this.heldCaret = null;
		this.pending = { follow: move.follow || this.pending.follow, strike: move.strike ?? this.pending.strike };
		view.requestMeasure({
			key: this,
			read: () => {
				const at = view.coordsAtPos(view.state.selection.main.head);
				if (!at) return null;
				return {
					x: at.left, y: at.top, bottom: at.bottom,
					paper: this.front.getBoundingClientRect(),
					rightEdge: view.contentDOM.getBoundingClientRect().right,
				};
			},
			write: (seen) => {
				const { follow, strike } = this.pending;
				this.pending = { follow: false, strike: null };
				if (!seen || this.destroyed) return;
				const now = { x: seen.x, y: seen.y };
				const inCell = !!view.dom.parentElement?.closest(".cm-editor");
				if ((strike === "key" || strike === "space") && this.settings.marginBell && !inCell
					&& crossesBell(this.caret, now, seen.rightEdge, view.defaultCharacterWidth)) this.owner.sound("bell");
				this.caretX = seen.x - seen.paper.left;
				const scroller = this.scroller;
				if (follow && scroller) {
					const distance = seen.bottom - (seen.paper.top + this.geometry.editorHeight - LINE_CLEARANCE);
					if (Math.abs(distance) >= 1) {
						const before = scroller.scrollTop;
						scroller.scrollTop = before + distance;
						now.y -= scroller.scrollTop - before;
					}
				}
				this.caret = now;
				this.schedule();
			},
		});
	}

	destroy(): void {
		const line = this.host.isShown() ? this.view.currentMode.getScroll() : this.topLine;
		this.destroyed = true;
		this.observer.disconnect();
		this.scene?.destroy();
		this.host.win.cancelAnimationFrame(this.frame);
		this.host.win.clearTimeout(this.strikeTimer);
		this.host.removeEventListener("scroll", this.schedule, { capture: true });
		for (const event of ["wheel", "pointerdown", "keydown"]) this.host.removeEventListener(event, this.opened, { capture: true });
		this.back.remove();
		this.front.remove();
		this.host.removeClass("fst-host");
		for (const name of Array.from(this.host.style)) if (name.startsWith("--fst-")) this.host.style.removeProperty(name);
		for (const key of Object.keys(this.host.dataset)) if (key.startsWith("fst")) delete this.host.dataset[key];
		if (this.host.isConnected) restoreScroll(this.view, line);
	}

	private get scroller(): HTMLElement | null {
		return this.host.querySelector<HTMLElement>(this.view.getMode() === "source"
			? ":scope > .markdown-source-view .cm-scroller" : ":scope > .markdown-reading-view .markdown-preview-view");
	}

	/** Blank paper above the note, so that even its first line can sit at the carriage. */
	private get topPadding(): number {
		return Math.max(TOP_CLEARANCE, Math.round(this.geometry.editorHeight - this.settings.fontSize * 1.54 - LINE_CLEARANCE));
	}

	/** The scroll position that shows the start of the note at the top of the page. */
	private get start(): number {
		return this.view.getMode() === "source" ? Math.max(0, this.topPadding - TOP_CLEARANCE) : 0;
	}

	private bindButton(button: HTMLButtonElement, action: DeskAction): void {
		// Keep the caret in the note.
		button.addEventListener("mousedown", (event) => event.preventDefault());
		button.addEventListener("click", () => this.owner.act(action, this.host));
	}

	private strikeHammer(): void {
		this.carriage.addClass("is-striking");
		this.host.win.clearTimeout(this.strikeTimer);
		this.strikeTimer = this.host.win.setTimeout(() => this.carriage.removeClass("is-striking"), 65);
	}

	private once(layer: string, key: string, draw: () => void): void {
		if (this.drawn[layer] === key) return;
		this.drawn[layer] = key;
		draw();
	}

	private wantedWidth(): number {
		const { pageFit, pageSize, focus, wideMargins } = this.settings;
		if (pageFit === "own") return paperForSize(pageSize, focus);
		// A theme can ask for no limit at all, which leaves the ruler without a width.
		const line = pageFit === "obsidian" && this.owner.readableLineLength ? this.ruler.getBoundingClientRect().width : 0;
		return line ? paperForLine(line, pageMargins(wideMargins)) : Infinity;
	}

	private layout(): void {
		if (this.destroyed) return;
		const { width, height } = this.host.getBoundingClientRect();
		// A hidden tab has no size; keep the last drawing until it is shown.
		if (!width || !height) {
			if (!this.geometry) this.geometry = deskGeometry(1, 1, { paperWidth: 1, focus: false, hideMachine: false, accent: "none" });
			return;
		}
		const s = this.settings, reading = this.view.getMode() === "preview";
		const before = this.geometry;
		const g = deskGeometry(width, height, {
			paperWidth: this.wantedWidth(), focus: s.focus, hideMachine: reading || (s.focus && s.hideMachineInFocus), accent: s.accent,
		});
		if (before && (before.paperWidth !== g.paperWidth || before.editorHeight !== g.editorHeight)) this.holdCaret();
		this.geometry = g;
		const paper = paperOutline(g.paperWidth, g.paperHeight, s.curledPaper);
		this.host.setCssProps({
			"--fst-paper-left": `${g.gutter}px`, "--fst-paper-top": `${g.paperTop}px`,
			"--fst-paper-width": `${g.paperWidth}px`, "--fst-paper-height": `${g.paperHeight}px`,
			"--fst-editor-height": `${g.editorHeight}px`, "--fst-top-padding": `${this.topPadding}px`,
			"--fst-outline": `path("${paper.outline}")`, "--fst-rail-y": `${g.railY}px`,
			"--fst-curl-height": `${Math.max(56, Math.min(104, g.paperWidth * 0.13)) * 1.65}px`,
		});
		const scroller = this.scroller;
		if (scroller && !reading) {
			scroller.scrollTop += this.start - this.laidOutStart;
			this.laidOutStart = this.start;
		}
		this.lip.setAttribute("d", paper.lip);
		for (const [action, direction] of [["smaller", -1], ["bigger", 1]] as const) {
			this.controls.get(action)?.setAttribute("aria-disabled", String(this.steppedSize(direction) === null));
		}
		this.host.dataset.fstMachine = g.hideMachine ? "hidden" : "shown";
		this.layoutDesk(g);
		this.once("border", `${s.focus ? "none" : s.border}:${g.paperWidth}:${g.paperHeight}`, () =>
			setSvg(this.border, s.focus ? "" : marginArt(s.border, g.paperWidth, g.paperHeight)));
		this.drawn.night = "";
		this.motion();
	}

	/** The page is about to change size or wrap its lines again. Keep the line being written where it is, if it can be seen. */
	private holdCaret(): void {
		if (this.view.getMode() !== "source" || !this.host.isShown()) return;
		// The editor corrects its own scroll position over a few frames as it measures the new lines.
		this.holdFrames = 6;
		if (this.heldCaret !== null) return;
		const editor = this.editor, now = editor && this.caretToCarriage(editor);
		if (!now || now.top >= 0 || now.bottom <= -this.geometry.editorHeight) return;
		// At the carriage it stays there. Further up the page it keeps its place from the top, as the rest of the text does.
		this.heldCaret = now.bottom > now.top - now.bottom ? { from: "carriage", distance: now.bottom }
			: { from: "top", distance: now.bottom + this.geometry.editorHeight };
		const correct = (): void => {
			if (this.heldCaret === null || this.destroyed) return;
			editor.requestMeasure({
				key: correct,
				read: () => this.caretToCarriage(editor),
				write: (seen) => {
					if (!seen || !this.heldCaret) return;
					const { from, distance } = this.heldCaret;
					const wanted = from === "carriage" ? distance : Math.min(distance - this.geometry.editorHeight, -LINE_CLEARANCE);
					if (Math.abs(seen.bottom - wanted) >= 1) editor.scrollDOM.scrollTop += seen.bottom - wanted;
				},
			});
			if (--this.holdFrames > 0) this.host.win.requestAnimationFrame(correct);
			else this.heldCaret = null;
		};
		this.host.win.requestAnimationFrame(correct);
	}

	/** Where the caret is, measured from the bottom of the writing area. */
	private caretToCarriage(editor: EditorView): { top: number; bottom: number } | null {
		const at = editor.coordsAtPos(editor.state.selection.main.head);
		const edge = this.front.getBoundingClientRect().top + this.geometry.editorHeight;
		return at && { top: at.top - edge, bottom: at.bottom - edge };
	}

	private get editor(): EditorView | null {
		const el = this.host.querySelector<HTMLElement>(":scope > .markdown-source-view .cm-editor");
		return el && EditorView.findFromDOM(el);
	}

	private layoutDesk(g: DeskGeometry): void {
		const s = this.settings, finish = s.focus ? "charcoal" : s.desk;
		const scenic = finish === "fireplace" || finish === "rainyWindow";
		const accent = g.showAccent && !g.lamps && !g.candles ? s.accent : "none";
		this.host.dataset.fstDesk = finish;
		this.once("desk", `${g.width}:${g.height}:${finish}:${scenic ? accent : ""}`, () => {
			if (this.scene && this.scene.finish !== finish) {
				this.scene.destroy();
				this.scene = null;
			}
			if (!scenic) return paintMaterial(this.material, g.width, g.height, finish);
			this.material.width = this.material.height = 1;
			if (!this.scene) {
				const fire = finish === "fireplace";
				this.host.setCssProps({
					"--fst-study": `url("${assetUrl(fire ? "desk-hearth-study.webp" : "desk-rain-study.webp")}")`,
					"--fst-opening": `url("${assetUrl(fire ? "desk-fireplace.webp" : "desk-rainy-window.webp")}")`,
				});
				this.scene = mountDeskScene(this.table, finish, () => assetUrl("desk-fireplace.webm"));
			}
			this.scene.resize(g, accent);
		});
		this.accent.toggleClass("fst-hidden", accent === "none");
		this.once("accent", accent, () => {
			setSvg(this.accent, deskAccentArt(accent));
			this.accent.dataset.kind = accent;
		});
		const reach = Math.min((g.gutter - 22) / 2, 128);
		const drop: Record<string, number> = { paperclip: 0.34, envelope: 0.73, sprig: 0.66 };
		this.accent.setCssProps({ left: `${accent === "paperclip" ? g.width - reach : reach}px`, top: `${g.height * (drop[accent] ?? 1)}px` });

		for (const [i, candles] of this.candles.entries()) {
			candles.toggleClass("fst-hidden", !g.candles);
			if (!g.candles) continue;
			const { left, top, scale } = g.candles;
			candles.setCssProps({
				left: `${i === 0 ? left : g.width - left - 160 * scale}px`, top: `${top}px`,
				width: `${160 * scale}px`, height: `${270 * scale}px`,
			});
		}
		this.pools.toggleClass("fst-hidden", !g.lamps);
		this.edge.toggleClass("fst-hidden", !g.lamps);
		for (const [i, lamp] of this.lamps.entries()) {
			lamp.root.toggleClass("fst-hidden", !g.lamps);
			lamp.foot.toggleClass("fst-hidden", !g.lamps);
			if (!g.lamps) continue;
			const kind = g.linen ? "linen" : "brass";
			const body = assetUrl(`desk-lamp-${kind}-body.webp` satisfies AssetName);
			if (lamp.body.src !== body) lamp.body.src = body;
			lamp.glow.setCssProps({ "mask-image": `url("${assetUrl(`desk-lamp-${kind}-emitter.webp` satisfies AssetName)}")` });
			lamp.root.setCssProps({
				left: `${i === 0 ? g.left : g.width - g.left - 160 * g.scale}px`, top: `${g.top}px`,
				width: `${160 * g.scale}px`, height: `${270 * g.scale}px`,
			});
			lamp.foot.setCssProps({ left: `${i === 0 ? g.footX : g.width - g.footX}px`, top: `${g.footY}px`, "--fst-foot-scale": String(g.scale) });
		}
		this.once("lamps", [g.width, g.height, g.paperHeight, g.lamps, g.linen, this.lampColor, s.lampBrightness].join(), () => this.paintLamps(g));
	}

	private paintLamps(g: DeskGeometry): void {
		this.edgeMask = null;
		if (!g.lamps) return;
		const brightness = this.settings.lampBrightness;
		const pool = cachedMask(g.linen ? "poolLinen" : "poolBrass", 640, 440, (x, y) => desktopLight(x - 250, y - 40, g.linen));
		const onDesk = setupCanvas(this.pools, g.width, g.height);
		onDesk.globalAlpha = 0.82 * brightness;
		drawPair(onDesk, coloredMask(pool, this.lampColor), g.sourceX - 250 * g.scale, g.sourceY - 40 * g.scale, 640 * g.scale, 440 * g.scale, g.width);
		this.edgeMask = mask(EDGE_WIDTH, Math.ceil(g.paperHeight), (x, y) => paperEdgeLight(g, x, y));
		const onPaper = setupCanvas(this.edge, g.paperWidth, g.paperHeight);
		onPaper.globalAlpha = 0.9 * brightness;
		drawPair(onPaper, coloredMask(this.edgeMask, this.lampColor), 0, 0, EDGE_WIDTH, g.paperHeight, g.paperWidth);
	}

	private paintGrain(): void {
		const { texture, textureStrength: strength } = this.settings;
		const photo = texture === "classic" ? 0.35 * strength / 0.55 : texture === "cotton" ? 0.22 * strength : 0;
		this.once("grain", texture, () => this.host.setCssProps({
			"--fst-grain": photo ? `url("${assetUrl("paper-grain.webp")}")` : "none",
			"--fst-fibre": texture === "laid" || texture === "cotton" ? `url("${textureTile(texture).toDataURL()}")` : "none",
		}));
		this.host.setCssProps({ "--fst-grain-alpha": String(photo), "--fst-fibre-alpha": String(strength) });
	}

	private readonly opened = (event: Event): void => {
		this.opening = false;
		// Scrolling or clicking in the note moves on; pressing the page's own buttons doesn't.
		if (event.type !== "keydown" && !this.front.contains(event.target as Node)) this.heldCaret = null;
	};

	private readonly schedule = (): void => {
		if (this.frame || this.destroyed) return;
		this.frame = this.host.win.requestAnimationFrame(() => {
			this.frame = 0;
			if (!this.destroyed) this.motion();
		});
	};

	/** Everything that follows the caret or the scroll position. */
	private motion(): void {
		if (this.host.isShown()) this.topLine = this.view.currentMode.getScroll();
		const g = this.geometry, scrolled = this.scroller?.scrollTop ?? 0;
		const x = carriageX(g.paperWidth, this.caretX);
		const stampY = STAMP.inset - Math.max(0, scrolled - this.start);
		this.host.setCssProps({ "--fst-carriage-x": `${x}px`, "--fst-feed": `${-scrolled}px`, "--fst-stamp-y": `${stampY}px` });
		this.stamp.toggleClass("fst-hidden", this.settings.stamp === "none" || stampY < -STAMP.size);
		if (this.settings.night && !g.hideMachine) {
			this.once("night", [x, this.lampColor, this.settings.lampBrightness].join(), () => this.paintNight(g, x));
		}
	}

	/** Darken the page except where the carriage lamp and the desk lamps reach. */
	private paintNight(g: DeskGeometry, x: number): void {
		const brightness = this.settings.lampBrightness;
		const light = cachedMask("capsule", 720, 440, (px, py) => capsuleLight(px - 360, 416 - py));
		const dx = x - 360, dy = g.railY - 22 - 416;
		const beam = setupCanvas(this.beam, g.paperWidth, g.paperHeight);
		beam.globalAlpha = 0.78;
		beam.drawImage(coloredMask(light, this.lampColor), dx, dy);
		const veil = setupCanvas(this.veil, g.paperWidth, g.paperHeight);
		veil.globalCompositeOperation = "source-over";
		veil.globalAlpha = 1;
		veil.fillStyle = "rgba(0,0,0,.66)";
		veil.fillRect(0, 0, g.paperWidth, g.paperHeight);
		veil.globalCompositeOperation = "destination-out";
		veil.globalAlpha = brightness;
		veil.drawImage(light, dx, dy);
		if (this.edgeMask) {
			veil.globalAlpha = brightness * 0.92;
			drawPair(veil, this.edgeMask, 0, 0, EDGE_WIDTH, g.paperHeight, g.paperWidth);
		}
		veil.globalAlpha = 1;
	}
}
