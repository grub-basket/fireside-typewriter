import { assetBytes, type AssetName } from "./asset-library.ts";

const faces: [AssetName, FontFaceDescriptors][] = [
	["CourierPrime-Regular.ttf", {}],
	["CourierPrime-Bold.ttf", { weight: "700" }],
	["CourierPrime-Italic.ttf", { style: "italic" }],
	["CourierPrime-BoldItalic.ttf", { weight: "700", style: "italic" }],
];

const loaded = new Map<Document, FontFace[]>();

/** Fonts belong to one document, so each pop-out window needs its own copy. */
export function loadFonts(doc: Document): void {
	if (loaded.has(doc)) return;
	const Face = (doc.win as Window & typeof globalThis).FontFace;
	const fonts = faces.map(([name, options]) => new Face("Fireside Courier Prime", assetBytes(name), options));
	loaded.set(doc, fonts);
	for (const font of fonts) doc.fonts.add(font);
}

/** Let go of a pop-out window that has closed. */
export function forgetFonts(doc: Document): void {
	loaded.delete(doc);
}

export function unloadFonts(): void {
	for (const [doc, fonts] of loaded) for (const font of fonts) doc.fonts.delete(font);
	loaded.clear();
}
