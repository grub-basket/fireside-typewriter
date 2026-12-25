import esbuild from "esbuild";

const prod = process.argv[2] === "production";
const base64 = Object.fromEntries([".webp", ".webm", ".ogg", ".ttf"].map((ext) => [ext, "base64"]));

const ctx = await esbuild.context({
	entryPoints: ["src/main.ts"],
	bundle: true,
	external: ["obsidian", "electron", "@codemirror/state", "@codemirror/view"],
	format: "cjs",
	target: "es2022",
	// Obsidian installs only main.js, so pictures and sounds travel inside it.
	loader: base64,
	sourcemap: prod ? false : "inline",
	minify: prod,
	outfile: "main.js",
	logLevel: "info",
});

if (prod) {
	await ctx.rebuild();
	process.exit(0);
} else {
	await ctx.watch();
}
