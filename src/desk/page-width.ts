import { clamp } from "./math.ts";

/** The page sizes offered, as the width of the paper in pixels. Its height always fills the pane. */
export const PAGE = { min: 480, max: 2000, step: 80, standard: 720 };
/** Focus draws the page this much wider. */
const FOCUS_WIDENING = 4 / 3;

export interface Margins {
	px: number;
	percent: number;
}

/** Blank space at each side of the paper: whichever of the two is smaller. */
export function pageMargins(wide: boolean): Margins {
	return wide ? { px: 76, percent: 13 } : { px: 46, percent: 9 };
}

/** The paper that leaves a line this long between its margins. */
export function paperForLine(line: number, { px, percent }: Margins): number {
	return Math.min(line + px * 2, line / (1 - percent / 50));
}

export function paperForSize(size: number, focus: boolean): number {
	return focus ? size * FOCUS_WIDENING : size;
}

/**
 * One step bigger or smaller than the page as it is drawn now, which may not be the
 * saved size: the pane can be too narrow for it, or the page may follow Obsidian.
 * @returns null when a step wouldn't change what is drawn
 */
export function steppedSize(drawn: number, widest: number, focus: boolean, direction: 1 | -1): number | null {
	const size = drawn / paperForSize(1, focus);
	if (direction > 0 ? drawn >= widest || size >= PAGE.max : size <= PAGE.min) return null;
	const notch = direction > 0 ? Math.floor(size / PAGE.step + 1e-6) + 1 : Math.ceil(size / PAGE.step - 1e-6) - 1;
	return clamp(notch * PAGE.step, PAGE.min, PAGE.max);
}
