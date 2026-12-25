import { decodeBase64 } from "./base64.ts";
import a0 from "./assets/CourierPrime-Bold.ttf";
import a1 from "./assets/CourierPrime-BoldItalic.ttf";
import a2 from "./assets/CourierPrime-Italic.ttf";
import a3 from "./assets/CourierPrime-Regular.ttf";
import a4 from "./assets/ambient-fire.ogg";
import a5 from "./assets/ambient-ocean.ogg";
import a6 from "./assets/ambient-quiet-night.ogg";
import a7 from "./assets/ambient-rain-on-roof.ogg";
import a8 from "./assets/ambient-rain.ogg";
import a9 from "./assets/ambient-train.ogg";
import a10 from "./assets/classic-bell.ogg";
import a11 from "./assets/classic-erase.ogg";
import a12 from "./assets/classic-key-1.ogg";
import a13 from "./assets/classic-key-2.ogg";
import a14 from "./assets/classic-key-3.ogg";
import a15 from "./assets/classic-return.ogg";
import a16 from "./assets/classic-space.ogg";
import a17 from "./assets/desk-fireplace.webm";
import a18 from "./assets/desk-fireplace.webp";
import a19 from "./assets/desk-hearth-study.webp";
import a20 from "./assets/desk-lamp-brass-body.webp";
import a21 from "./assets/desk-lamp-brass-emitter.webp";
import a22 from "./assets/desk-lamp-linen-body.webp";
import a23 from "./assets/desk-lamp-linen-emitter.webp";
import a24 from "./assets/desk-rain-study.webp";
import a25 from "./assets/desk-rainy-window.webp";
import a26 from "./assets/electric-bell.ogg";
import a27 from "./assets/electric-erase.ogg";
import a28 from "./assets/electric-key-1.ogg";
import a29 from "./assets/electric-key-2.ogg";
import a30 from "./assets/electric-key-3.ogg";
import a31 from "./assets/electric-return.ogg";
import a32 from "./assets/electric-space.ogg";
import a33 from "./assets/paper-grain.webp";
import a34 from "./assets/portable-bell.ogg";
import a35 from "./assets/portable-erase.ogg";
import a36 from "./assets/portable-key-1.ogg";
import a37 from "./assets/portable-key-2.ogg";
import a38 from "./assets/portable-key-3.ogg";
import a39 from "./assets/portable-return.ogg";
import a40 from "./assets/portable-space.ogg";
import a41 from "./assets/royal-bell.ogg";
import a42 from "./assets/royal-erase.ogg";
import a43 from "./assets/royal-key-1.ogg";
import a44 from "./assets/royal-key-2.ogg";
import a45 from "./assets/royal-key-3.ogg";
import a46 from "./assets/royal-return.ogg";
import a47 from "./assets/royal-space.ogg";
import a48 from "./assets/soft-bell.ogg";
import a49 from "./assets/soft-erase.ogg";
import a50 from "./assets/soft-key-1.ogg";
import a51 from "./assets/soft-key-2.ogg";
import a52 from "./assets/soft-key-3.ogg";
import a53 from "./assets/soft-return.ogg";
import a54 from "./assets/soft-space.ogg";
import a55 from "./assets/vintage-bell.ogg";
import a56 from "./assets/vintage-erase.ogg";
import a57 from "./assets/vintage-key-1.ogg";
import a58 from "./assets/vintage-key-2.ogg";
import a59 from "./assets/vintage-key-3.ogg";
import a60 from "./assets/vintage-return.ogg";
import a61 from "./assets/vintage-space.ogg";

/** Every picture, font and sound, base64-encoded by esbuild. */
const files = {
	"CourierPrime-Bold.ttf": a0,
	"CourierPrime-BoldItalic.ttf": a1,
	"CourierPrime-Italic.ttf": a2,
	"CourierPrime-Regular.ttf": a3,
	"ambient-fire.ogg": a4,
	"ambient-ocean.ogg": a5,
	"ambient-quiet-night.ogg": a6,
	"ambient-rain-on-roof.ogg": a7,
	"ambient-rain.ogg": a8,
	"ambient-train.ogg": a9,
	"classic-bell.ogg": a10,
	"classic-erase.ogg": a11,
	"classic-key-1.ogg": a12,
	"classic-key-2.ogg": a13,
	"classic-key-3.ogg": a14,
	"classic-return.ogg": a15,
	"classic-space.ogg": a16,
	"desk-fireplace.webm": a17,
	"desk-fireplace.webp": a18,
	"desk-hearth-study.webp": a19,
	"desk-lamp-brass-body.webp": a20,
	"desk-lamp-brass-emitter.webp": a21,
	"desk-lamp-linen-body.webp": a22,
	"desk-lamp-linen-emitter.webp": a23,
	"desk-rain-study.webp": a24,
	"desk-rainy-window.webp": a25,
	"electric-bell.ogg": a26,
	"electric-erase.ogg": a27,
	"electric-key-1.ogg": a28,
	"electric-key-2.ogg": a29,
	"electric-key-3.ogg": a30,
	"electric-return.ogg": a31,
	"electric-space.ogg": a32,
	"paper-grain.webp": a33,
	"portable-bell.ogg": a34,
	"portable-erase.ogg": a35,
	"portable-key-1.ogg": a36,
	"portable-key-2.ogg": a37,
	"portable-key-3.ogg": a38,
	"portable-return.ogg": a39,
	"portable-space.ogg": a40,
	"royal-bell.ogg": a41,
	"royal-erase.ogg": a42,
	"royal-key-1.ogg": a43,
	"royal-key-2.ogg": a44,
	"royal-key-3.ogg": a45,
	"royal-return.ogg": a46,
	"royal-space.ogg": a47,
	"soft-bell.ogg": a48,
	"soft-erase.ogg": a49,
	"soft-key-1.ogg": a50,
	"soft-key-2.ogg": a51,
	"soft-key-3.ogg": a52,
	"soft-return.ogg": a53,
	"soft-space.ogg": a54,
	"vintage-bell.ogg": a55,
	"vintage-erase.ogg": a56,
	"vintage-key-1.ogg": a57,
	"vintage-key-2.ogg": a58,
	"vintage-key-3.ogg": a59,
	"vintage-return.ogg": a60,
	"vintage-space.ogg": a61,
};

export type AssetName = keyof typeof files;

const mime: Record<string, string> = { webp: "image/webp", webm: "video/webm", ogg: "audio/ogg", ttf: "font/ttf" };
const urls = new Map<AssetName, string>();

export function hasAsset(name: string): name is AssetName {
	return Object.hasOwn(files, name);
}

export function assetBytes(name: AssetName): ArrayBuffer {
	return decodeBase64(files[name]);
}

/** Decoded on first use, so an unused scene costs no picture memory. */
export function assetUrl(name: AssetName): string {
	let url = urls.get(name);
	if (!url) {
		url = URL.createObjectURL(new Blob([assetBytes(name)], { type: mime[name.slice(name.lastIndexOf(".") + 1)] }));
		urls.set(name, url);
	}
	return url;
}

export function releaseAssets(): void {
	for (const url of urls.values()) URL.revokeObjectURL(url);
	urls.clear();
}
