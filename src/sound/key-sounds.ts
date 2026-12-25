// Adapted from Inkrail (MIT, (c) 2026 Aaryan Verma): packaging/windows/ui/audio.js
import { assetBytes, hasAsset } from "../asset-library.ts";
import type { DeskSettings } from "../settings.ts";
import type { Strike } from "../editor/strike.ts";

const samples = ["key-1", "key-2", "key-3", "space", "erase", "return", "bell"];
const MAX_OVERLAP = 5;

export class KeySounds {
	private context: AudioContext | null = null;
	private buffers = new Map<string, Promise<AudioBuffer>>();
	private playing = new Map<string, AudioBufferSourceNode[]>();

	/** Decode a typewriter's sounds early, so the first key isn't late. */
	prepare(settings: DeskSettings): void {
		if (!settings.keySounds) return;
		for (const sample of samples) this.load(`${settings.keySound}-${sample}.ogg`)?.catch(() => undefined);
	}

	play(strike: Strike | "bell", settings: DeskSettings): void {
		if (!settings.keySounds || !settings.keyVolume) return;
		const sample = strike === "key" ? `key-${1 + Math.floor(Math.random() * 3)}` : strike;
		void this.start(`${settings.keySound}-${sample}.ogg`, settings.keyVolume);
	}

	destroy(): void {
		void this.context?.close().catch(() => undefined);
		this.context = null;
		this.buffers.clear();
		this.playing.clear();
	}

	private load(name: string): Promise<AudioBuffer> | null {
		if (!hasAsset(name)) return null;
		const context = this.context ??= new AudioContext({ latencyHint: "interactive" });
		let buffer = this.buffers.get(name);
		if (!buffer) this.buffers.set(name, buffer = context.decodeAudioData(assetBytes(name)));
		return buffer;
	}

	private async start(name: string, volume: number): Promise<void> {
		try {
			const buffer = await this.load(name);
			const context = this.context;
			if (!buffer || !context) return;
			if (context.state === "suspended") await context.resume();
			const source = context.createBufferSource(), gain = context.createGain();
			gain.gain.value = volume;
			source.buffer = buffer;
			source.connect(gain).connect(context.destination);
			const voices = this.playing.get(name) ?? [];
			this.playing.set(name, voices);
			voices.push(source);
			if (voices.length > MAX_OVERLAP) voices[0].stop();
			source.onended = () => {
				voices.remove(source);
				source.disconnect();
				gain.disconnect();
			};
			source.start();
		} catch {
			// A missing or busy audio device must never get in the way of writing.
		}
	}
}
