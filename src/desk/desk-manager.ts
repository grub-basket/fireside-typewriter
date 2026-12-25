import { EditorView } from "@codemirror/view";
import { MarkdownView, WorkspaceWindow, type App, type WorkspaceLeaf } from "obsidian";
import { inkChanged } from "../editor/extension.ts";
import { loadFonts } from "../fonts.ts";
import type { DeskSettings } from "../settings.ts";
import { DeskStage, type StageHost } from "./stage.ts";

/** Puts a desk around every open note, and takes it away again. */
export class DeskManager {
	private readonly stages = new Map<HTMLElement, { stage: DeskStage; view: MarkdownView; mode: string; doc: Document }>();

	constructor(private readonly app: App, private readonly owner: StageHost) {}

	/** Match the desks to the open notes. Safe to call as often as the layout changes. */
	sync(settings: DeskSettings): void {
		const open = new Set<HTMLElement>();
		if (settings.atDesk) {
			this.app.workspace.iterateAllLeaves((leaf) => {
				const view = leaf.view;
				if (!(view instanceof MarkdownView) || !this.isMainArea(leaf)) return;
				open.add(view.contentEl);
				let known = this.stages.get(view.contentEl);
				// Moved to another window: fonts, timers and observers belong to the old one.
				if (known && known.doc !== view.contentEl.doc) {
					known.stage.destroy();
					this.stages.delete(view.contentEl);
					known = undefined;
				}
				if (!known) this.mount(view, settings);
				else if (known.mode !== view.getMode()) {
					known.mode = view.getMode();
					known.stage.update(settings);
					known.stage.open();
				}
			});
		}
		for (const [el, { stage, view }] of this.stages) {
			if (open.has(el)) continue;
			this.stages.delete(el);
			stage.destroy();
			this.refreshInk(view);
		}
	}

	update(settings: DeskSettings): void {
		for (const { stage, view } of this.stages.values()) {
			stage.update(settings);
			this.refreshInk(view);
		}
	}

	reflectControls(): void {
		for (const { stage } of this.stages.values()) stage.reflectControls();
	}

	noteOpened(): void {
		const view = this.app.workspace.getActiveViewOfType(MarkdownView);
		if (view) this.stages.get(view.contentEl)?.stage.open();
	}

	/** The desk being written at, if the active pane has one. */
	activeHost(): HTMLElement | null {
		const host = this.app.workspace.getActiveViewOfType(MarkdownView)?.contentEl;
		return host && this.stages.has(host) ? host : null;
	}

	/** The page size one step away from what this desk shows, or null if it can't change. */
	steppedSize(host: HTMLElement, direction: 1 | -1): number | null {
		return this.stages.get(host)?.stage.steppedSize(direction) ?? null;
	}

	stageFor(editor: EditorView): DeskStage | null {
		const host = editor.dom.closest<HTMLElement>(".fst-host");
		return host ? this.stages.get(host)?.stage ?? null : null;
	}

	private mount(view: MarkdownView, settings: DeskSettings): void {
		loadFonts(view.contentEl.doc);
		this.stages.set(view.contentEl, { stage: new DeskStage(view, this.owner, settings), view, mode: view.getMode(), doc: view.contentEl.doc });
		this.refreshInk(view);
	}

	private isMainArea(leaf: WorkspaceLeaf): boolean {
		return leaf.getRoot() === this.app.workspace.rootSplit || leaf.getContainer() instanceof WorkspaceWindow;
	}

	/** Includes the small editor inside a table cell, if one is open. */
	private refreshInk(view: MarkdownView): void {
		view.contentEl.querySelectorAll<HTMLElement>(".cm-editor").forEach((el) => {
			const editor = EditorView.findFromDOM(el);
			editor?.dispatch({ effects: inkChanged.of(null) });
			editor?.requestMeasure();
		});
	}
}
