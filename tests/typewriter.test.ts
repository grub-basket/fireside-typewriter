import assert from "node:assert/strict";
import { test } from "node:test";
import { carriageX, deskGeometry } from "../src/desk/geometry.ts";
import { PAGE, pageMargins, paperForLine, steppedSize } from "../src/desk/page-width.ts";
import { wearRuns } from "../src/editor/ink-wear.ts";
import { crossesBell, strikeFor } from "../src/editor/strike.ts";
import { defaults, normalizeSettings } from "../src/settings.ts";

const edit = (event: string, inserted = "", deleted = 0) =>
	strikeFor({ isUserEvent: (e) => event === e || event.startsWith(`${e}.`), inserted, deleted });

test("each kind of typing has its own sound", () => {
	assert.equal(edit("input.type", "a"), "key");
	assert.equal(edit("input.type.compose", "é"), "key");
	assert.equal(edit("input.type", " "), "space");
	assert.equal(edit("input", "\n"), "return");
	assert.equal(edit("delete.backward", "", 1), "erase");
});

test("edits nobody typed are silent", () => {
	assert.equal(edit("", "sync"), null);
	assert.equal(edit("undo", "back"), null);
	assert.equal(edit("input.paste", "pasted\ntext"), null);
	assert.equal(edit("input.drop", "x"), null);
	assert.equal(edit("delete.backward"), null);
});

test("the bell rings once per line, not on wrap or when clicking away", () => {
	assert.equal(crossesBell({ x: 415, y: 10 }, { x: 425, y: 10 }, 500, 10), true);
	assert.equal(crossesBell({ x: 425, y: 10 }, { x: 435, y: 10 }, 500, 10), false);
	assert.equal(crossesBell({ x: 415, y: 10 }, { x: 425, y: 40 }, 500, 10), false);
	assert.equal(crossesBell(null, { x: 425, y: 10 }, 500, 10), false);
});

test("uneven ink leaves accents, emoji and other scripts whole", () => {
	const line = "Dear e\u0301lan 👩‍🚀 नमस्ते, hello there";
	for (const { from, to } of wearRuns(line)) {
		assert.match(line.slice(from, to), /^[!-~]+$/);
		assert.ok(!(line.charCodeAt(to) > 127), "a letter before a combining mark was split off");
	}
	assert.ok(wearRuns("The quick brown fox jumps over the lazy dog").length > 5);
});

test("uneven ink doesn't change as more is typed", () => {
	const short = wearRuns("The quick brown fox "), long = wearRuns("The quick brown fox jumps");
	assert.deepEqual(long.slice(0, short.length), short);
});

test("the paper fits panes of any size", () => {
	for (const [w, h] of [[1600, 1000], [700, 900], [300, 400], [120, 80], [1, 1]]) for (const paperWidth of [480, 720, Infinity]) {
		const g = deskGeometry(w, h, { paperWidth, focus: false, hideMachine: false, accent: "none" });
		assert.ok(g.paperWidth <= w && g.paperHeight <= h && g.editorHeight >= 1, `${w}x${h}`);
		const x = carriageX(g.paperWidth, 9999);
		assert.ok(x >= 0 && x <= g.paperWidth, `${w}x${h}`);
	}
});

test("page size steps from what is on screen", () => {
	assert.equal(steppedSize(720, 1500, false, 1), 800);
	assert.equal(steppedSize(720, 1500, false, -1), 640);
	assert.equal(steppedSize(960, 1500, true, 1), 800);
	assert.equal(steppedSize(852, 1500, false, 1), 880);
	assert.equal(steppedSize(1000, 1000, false, 1), null);
	assert.equal(steppedSize(1000, 1000, false, -1), 960);
	assert.equal(steppedSize(PAGE.min, 1500, false, -1), null);
	assert.equal(steppedSize(PAGE.max, 3000, false, 1), null);
	assert.equal(steppedSize(300, 300, false, 1), null);
});

test("a page that follows Obsidian leaves its line length between the margins", () => {
	for (const line of [300, 432, 700, 1100]) for (const wide of [true, false]) {
		const margins = pageMargins(wide), paper = paperForLine(line, margins);
		assert.ok(Math.abs(paper - 2 * Math.min(margins.px, paper * margins.percent / 100) - line) < 0.001, `${line}`);
	}
});

test("damaged settings fall back instead of breaking the desk", () => {
	assert.deepEqual(normalizeSettings(null), defaults);
	const s = normalizeSettings({ desk: "toString", fontSize: 900, inkWear: NaN, night: "yes", mechanism: "copper", extra: 1 });
	assert.equal(s.desk, defaults.desk);
	assert.equal(s.fontSize, 28);
	assert.equal(s.inkWear, defaults.inkWear);
	assert.equal(s.night, false);
	assert.equal(s.mechanism, "copper");
	assert.ok(!("extra" in s));
});
