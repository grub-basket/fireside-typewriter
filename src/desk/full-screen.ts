/** The parts of Electron's window we use. Obsidian puts it on each of its windows. */
interface ElectronWindow {
	isDestroyed(): boolean;
	isFullScreen(): boolean;
	setFullScreen(on: boolean): void;
	on(event: "leave-full-screen", listener: () => void): void;
	removeListener(event: "leave-full-screen", listener: () => void): void;
}

/** Obsidian closes these with Escape without marking the key as used. */
const CLOSES_QUIETLY = ".menu, .document-search-container";

interface Shown {
	host: HTMLElement;
	doc: Document;
	/** Notices when one of the quiet ones closes. */
	watcher: MutationObserver;
	window: ElectronWindow | undefined;
	/** The window was full screen before we asked, so it should stay that way. */
	already: boolean;
}

/** Lets one desk cover its whole window, with the window itself in full screen. */
export class FullScreen {
	private shown: Shown | null = null;
	private closedAt = 0;
	/** Nothing of Obsidian's was closed by the key now being pressed. */
	private unused = false;

	/** @param escapeIsTaken whether the editor needs Escape itself, as Vim does */
	constructor(private readonly escapeIsTaken: () => boolean, private readonly changed: () => void) {}

	covers(host: HTMLElement): boolean {
		return this.shown?.host === host;
	}

	toggle(host: HTMLElement): void {
		if (this.covers(host)) this.exit();
		else this.enter(host);
	}

	/** Go on with another note in the same window, or stop if there is none. */
	follow(host: HTMLElement | null): void {
		if (!this.shown) return;
		// A note keeps its element when it moves to another window, so look at the window first.
		if (!host || host.doc !== this.shown.doc) return this.exit();
		if (this.shown.host === host) return;
		this.shown.host.removeClass("fst-full-screen");
		this.shown.host = host;
		host.addClass("fst-full-screen");
		this.changed();
	}

	/** Escape was pressed and nothing on the page wanted it. True if that ended full screen. */
	escape(): boolean {
		if (!this.shown || !this.unused || this.escapeIsTaken()) return false;
		this.exit();
		return true;
	}

	exit(): void {
		const shown = this.shown;
		if (!shown) return;
		this.shown = null;
		shown.host.removeClass("fst-full-screen");
		shown.doc.defaultView?.removeEventListener("keydown", this.onKeydown);
		shown.doc.removeEventListener("keydown", this.onPress, { capture: true });
		shown.watcher.disconnect();
		// A pop-out that was closed has no window left to restore.
		if (shown.window && !shown.window.isDestroyed()) {
			shown.window.removeListener("leave-full-screen", this.onLeft);
			if (!shown.already) shown.window.setFullScreen(false);
		}
		this.changed();
	}

	private enter(host: HTMLElement): void {
		this.exit();
		const window = (host.win as Window & { electronWindow?: ElectronWindow }).electronWindow;
		const watcher = new MutationObserver((records) => this.noteClosed(records));
		watcher.observe(host.doc.body, { childList: true, subtree: true });
		this.shown = { host, doc: host.doc, watcher, window, already: window?.isFullScreen() ?? false };
		// Each window has a clock of its own, so an earlier time means nothing here.
		this.closedAt = 0;
		host.addClass("fst-full-screen");
		// Last in line, so that everything else on the page gets Escape first.
		host.win.addEventListener("keydown", this.onKeydown);
		host.doc.addEventListener("keydown", this.onPress, { capture: true });
		// Leaving with the system's own button or shortcut should end it too.
		window?.on("leave-full-screen", this.onLeft);
		if (!this.shown.already) window?.setFullScreen(true);
		this.changed();
	}

	private readonly onLeft = (): void => this.exit();

	private noteClosed(records: MutationRecord[]): void {
		const quiet = records.some((record) => Array.from(record.removedNodes).some((node) => node.instanceOf(HTMLElement) && node.matches(CLOSES_QUIETLY)));
		if (quiet) this.closedAt = this.shown?.doc.defaultView?.performance.now() ?? 0;
	}

	/** Runs after Obsidian's own shortcuts, and before the page gets the key. */
	private readonly onPress = (event: KeyboardEvent): void => {
		if (this.shown) this.noteClosed(this.shown.watcher.takeRecords());
		// A dialog that stays open may still have used it, to clear its search box for one.
		const dialog = this.shown?.doc.querySelector(".modal-container");
		this.unused = !event.defaultPrevented && !dialog && this.closedAt < event.timeStamp;
	};

	/** The note editor marks every Escape as used, so it calls `escape` itself instead. */
	private readonly onKeydown = (event: KeyboardEvent): void => {
		if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) return;
		if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
		if (this.escape()) event.preventDefault();
	};
}
