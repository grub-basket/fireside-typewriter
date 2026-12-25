// Adapted from Inkrail (MIT, (c) 2026 Aaryan Verma): packaging/windows/ui/desk.js
import { clamp, mix, smooth } from "./math.ts";

/** Space kept between the last visible line and the bottom of the writing area. */
export const LINE_CLEARANCE = 6;
/** Space on the paper below the writing area: hammer, rail, carriage and buttons. */
const MACHINE_SPACE = 150;
const CONTROLS_SPACE = 62;

export interface GeometryOptions {
	/** The paper width asked for. Infinity fills the pane. */
	paperWidth: number;
	focus: boolean;
	/** Reading view and hidden machine: the writing area reaches the buttons. */
	hideMachine: boolean;
	accent: string;
}

export interface DeskGeometry {
	width: number;
	height: number;
	paperWidth: number;
	/** The widest paper this pane has room for. */
	widestPaper: number;
	paperHeight: number;
	paperTop: number;
	gutter: number;
	editorHeight: number;
	railY: number;
	hideMachine: boolean;
	showAccent: boolean;
	lamps: boolean;
	/** Where the left candles stand, low and close to the paper. The right ones mirror them. */
	candles: { left: number; top: number; scale: number } | null;
	linen: boolean;
	scale: number;
	left: number;
	top: number;
	sourceX: number;
	sourceY: number;
	footX: number;
	footY: number;
}

export function deskGeometry(width: number, height: number, options: GeometryOptions): DeskGeometry {
	width = Math.max(1, width);
	height = Math.max(1, height);
	const margin = clamp(width * 0.06, 8, 52);
	const widestPaper = Math.max(1, width - margin * 2);
	const paperWidth = Math.min(options.paperWidth, widestPaper);
	const gutter = (width - paperWidth) / 2;
	const paperTop = clamp(height * 0.05, 10, 40);
	const paperHeight = Math.max(1, height - paperTop - clamp(height * 0.04, 0, 32));
	const scale = clamp((gutter - 44) / 160, 0.1, 1.52);
	const left = Math.max(12, gutter - 26 - 160 * scale);
	const top = Math.max(70, Math.min(height - 270 * scale - 48, height * 0.61 - 225.5433 * scale));
	const showAccent = !options.focus && gutter >= 156 && height >= 400;
	const candleScale = Math.min(scale, 1.15);
	const candles = showAccent && options.accent === "candles"
		? { left: gutter - 26 - 160 * candleScale, top: height - 28 - 245 * candleScale, scale: candleScale } : null;
	const linen = options.accent === "linenLamps";
	const lamps = showAccent && (linen || options.accent === "brassLamps");
	const editorHeight = Math.max(1, paperHeight - (options.hideMachine ? CONTROLS_SPACE : MACHINE_SPACE));
	return {
		width, height, paperWidth, widestPaper, paperHeight, paperTop, gutter, editorHeight,
		railY: editorHeight + 38,
		hideMachine: options.hideMachine,
		showAccent, linen, lamps, candles, scale, left, top,
		sourceX: left + (linen ? 60.0325 : 112.5853) * scale,
		sourceY: top + (linen ? 100.1217 : 67.0969) * scale,
		footX: left + 46.8735 * scale,
		footY: top + 225.5433 * scale,
	};
}

/** The carriage follows the caret but never slides off the rail. */
export function carriageX(paperWidth: number, caretX: number): number {
	return clamp(caretX, Math.min(64, paperWidth / 2), Math.max(paperWidth / 2, paperWidth - 64));
}

export function lightRGB(warmth: number): [number, number, number] {
	warmth = clamp(warmth, 0, 1);
	const cool = [0.92, 0.96, 1], middle = [1, 0.86, 0.65], amber = [1, 0.64, 0.3];
	const [from, to, t] = warmth <= 0.5 ? [cool, middle, warmth * 2] : [middle, amber, (warmth - 0.5) * 2];
	return [mix(from[0], to[0], t), mix(from[1], to[1], t), mix(from[2], to[2], t)];
}

export function desktopLight(x: number, y: number, linen: boolean): number {
	const rise = Math.max(0, y), width = (linen ? 55 : 32) + rise * (linen ? 0.72 : 0.53);
	const cross = (x - 8 - rise * (linen ? 0.32 : 0.22)) / width;
	return Math.exp(-1.9 * cross * cross) / (1 + (rise / 158) ** 2)
		* smooth(-12, 20, y) * (1 - smooth(235, 370, y));
}

export function capsuleLight(x: number, rise: number): number {
	const d = Math.abs(x), up = Math.max(0, rise);
	if (d >= 360 || rise >= 416 || rise <= -24) return 0;
	const main = Math.exp(-1.2 * (d / (22 + up * 1.35)) ** 2.6 - (up / 135) ** 1.5);
	const bounce = 0.1 * Math.exp(-((x / 160) ** 2) - ((rise - 70) / 170) ** 2);
	return (1 - (1 - main) * (1 - bounce)) * Math.exp(-((Math.max(0, -rise) / 7) ** 2))
		* (1 - smooth(312, 360, d)) * (1 - smooth(368, 416, rise)) * (1 - smooth(12, 24, -rise));
}

export function paperEdgeLight(g: DeskGeometry, x: number, y: number): number {
	if (!g.lamps || x < 0 || x >= 42) return 0;
	const atEdge = desktopLight((g.gutter - g.sourceX) / g.scale, (g.paperTop + y - g.sourceY) / g.scale, g.linen);
	return Math.min(1, atEdge * 2.25) * Math.exp(-x / 13) * (1 - smooth(27, 42, x));
}

/** SVG path of the sheet, and of the light catching its curled top edge. */
export function paperOutline(width: number, height: number, curved: boolean): { outline: string; lip: string } {
	if (!curved) {
		return {
			outline: `M3 0 H${width - 3} Q${width} 0 ${width} 3 V${height} H0 V3 Q0 0 3 0 Z`,
			lip: "",
		};
	}
	const depth = clamp(width * 0.13, 56, 104), inset = clamp(width * 0.09, 22, 64);
	const lip = `M0 ${depth} C0 ${depth * 0.48} ${inset * 0.42} 4 ${inset} 4 C${width * 0.34} -1 ${width * 0.66} -1 ${width - inset} 4 C${width - inset * 0.42} 4 ${width} ${depth * 0.48} ${width} ${depth}`;
	return { lip, outline: `${lip} V${height} H0 Z` };
}
