import { Prec, RangeSetBuilder, StateEffect, type Extension, type Transaction } from "@codemirror/state";
import { Decoration, EditorView, keymap, ViewPlugin, type DecorationSet, type ViewUpdate } from "@codemirror/view";
import { wearRuns, type Wear } from "./ink-wear.ts";
import { strikeFor, type Strike } from "./strike.ts";

/** The desk around an editor, if it has one. */
export interface EditorDesk {
	readonly wornInk: boolean;
	caretMoved(view: EditorView, move: { follow: boolean; strike: Strike | null }): void;
}

/** Sent to an editor when its desk appears, goes away or changes its ink. */
export const inkChanged = StateEffect.define<null>();

const marks = Object.fromEntries((["heavy-1", "heavy-2", "light-1", "light-2", "light-3"] satisfies Wear[])
	.map((wear) => [wear, Decoration.mark({ class: `fst-ink-${wear}` })])) as Record<Wear, Decoration>;

function wornInk(view: EditorView, desk: EditorDesk | null): DecorationSet {
	if (!desk?.wornInk) return Decoration.none;
	const builder = new RangeSetBuilder<Decoration>();
	for (const { from, to } of view.visibleRanges) {
		for (let pos = from; pos <= to;) {
			const line = view.state.doc.lineAt(pos);
			for (const run of wearRuns(line.text, Math.max(0, from - line.from), Math.min(line.length, to - line.from))) {
				builder.add(line.from + run.from, line.from + run.to, marks[run.wear]);
			}
			pos = line.to + 1;
		}
	}
	return builder.finish();
}

/** A table cell is its own small editor inside the note's. Only the one being typed in should count. */
function typingInCell(view: EditorView): boolean {
	const focused = view.dom.doc.activeElement?.closest(".cm-editor");
	return !!focused && focused !== view.dom && view.dom.contains(focused);
}

function strikeOf(transaction: Transaction): Strike | null {
	if (!transaction.docChanged) return null;
	let inserted = "", deleted = 0;
	transaction.changes.iterChanges((from, to, _fromB, _toB, text) => {
		deleted += to - from;
		inserted += text.toString();
	});
	return strikeFor({ isUserEvent: (event) => transaction.isUserEvent(event), inserted, deleted });
}

/** Runs when Escape is pressed in an editor and nothing else there, such as autocomplete, has a use for it. */
export function unusedEscape(run: () => boolean): Extension {
	return Prec.lowest(keymap.of([{ key: "Escape", run }]));
}

export function deskExtension(deskFor: (view: EditorView) => EditorDesk | null): Extension {
	const ink = ViewPlugin.fromClass(class {
		decorations: DecorationSet;

		constructor(view: EditorView) {
			this.decorations = wornInk(view, deskFor(view));
		}

		update(update: ViewUpdate) {
			const changed = update.docChanged || update.viewportChanged
				|| update.transactions.some((tr) => tr.effects.some((effect) => effect.is(inkChanged)));
			if (changed) this.decorations = wornInk(update.view, deskFor(update.view));
		}
	}, { decorations: (plugin) => plugin.decorations });

	const typing = EditorView.updateListener.of((update) => {
		// Vim motions move the caret first and ask to scroll to it separately.
		const follow = update.transactions.some((tr) => tr.scrollIntoView && !tr.isUserEvent("select.pointer"));
		if (!follow && !update.docChanged && !update.selectionSet && !update.geometryChanged) return;
		const desk = deskFor(update.view);
		if (!desk || typingInCell(update.view)) return;
		let strike: Strike | null = null;
		for (const transaction of update.transactions) strike = strikeOf(transaction) ?? strike;
		// Typing and arrow keys ask for the caret to be in view. Clicks and edits
		// arriving from elsewhere don't, and must not pull the page away.
		desk.caretMoved(update.view, { follow: follow && update.view.hasFocus, strike });
	});

	return [ink, typing];
}
