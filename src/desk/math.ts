export const clamp = (n: number, low: number, high: number): number => Math.max(low, Math.min(high, n));
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export function smooth(low: number, high: number, x: number): number {
	const t = clamp((x - low) / (high - low), 0, 1);
	return t * t * (3 - 2 * t);
}
