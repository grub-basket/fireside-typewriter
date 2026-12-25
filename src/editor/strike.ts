/** What the typewriter does for one edit. The names match the sound files. */
export type Strike = "key" | "space" | "erase" | "return";

export interface Edit {
	/** Whether the transaction carries this CodeMirror user event. */
	isUserEvent(event: string): boolean;
	inserted: string;
	deleted: number;
}

/** Pastes, drops, undo and edits made by other plugins stay silent. */
export function strikeFor(edit: Edit): Strike | null {
	if (edit.isUserEvent("delete")) return edit.deleted > 0 ? "erase" : null;
	if (!edit.isUserEvent("input") || edit.isUserEvent("input.paste") || edit.isUserEvent("input.drop")) return null;
	if (edit.inserted.includes("\n")) return "return";
	if (!edit.inserted) return edit.deleted > 0 ? "erase" : null;
	return /^\s+$/.test(edit.inserted) ? "space" : "key";
}

/** The bell rings once, as the caret passes the point where eight characters still fit. */
export function crossesBell(before: { x: number; y: number } | null, after: { x: number; y: number }, rightEdge: number, charWidth: number): boolean {
	if (!before || Math.abs(before.y - after.y) > 2) return false;
	const point = rightEdge - 8 * charWidth;
	return before.x < point && after.x >= point;
}
