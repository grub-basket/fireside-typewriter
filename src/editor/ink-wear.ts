/** Heavy strikes print bolder, light ones paler. Most letters are left alone. */
export type Wear = "heavy-1" | "heavy-2" | "light-1" | "light-2" | "light-3";

/**
 * Chosen from the letter and its place in the line, so ink stays put while you
 * type and other lines never change.
 */
export function wearAt(column: number, code: number): Wear | null {
	let hash = Math.imul(column + 1, 0x9e3779b1) ^ Math.imul(code, 0x85ebca6b);
	hash = Math.imul(hash ^ (hash >>> 15), 0xc2b2ae35);
	hash = (hash ^ (hash >>> 13)) >>> 0;
	const strike = hash % 100, pressure = Math.floor(hash / 100) % 3;
	if (strike < 24) return pressure === 0 ? "heavy-2" : "heavy-1";
	if (strike < 42) return pressure === 0 ? "light-1" : pressure === 1 ? "light-2" : "light-3";
	return null;
}

export interface WearRun { from: number; to: number; wear: Wear }

/** Only plain ASCII letters: splitting accents, emoji or joined scripts would break them. */
export function wearRuns(line: string, from = 0, to = line.length): WearRun[] {
	const runs: WearRun[] = [];
	for (let i = from; i < to; i++) {
		const code = line.charCodeAt(i);
		if (code < 33 || code > 126 || line.charCodeAt(i + 1) > 127) continue;
		const wear = wearAt(i, code), last = runs[runs.length - 1];
		if (!wear) continue;
		if (last && last.to === i && last.wear === wear) last.to++;
		else runs.push({ from: i, to: i + 1, wear });
	}
	return runs;
}
