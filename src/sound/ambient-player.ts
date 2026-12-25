// Adapted from Inkrail (MIT, (c) 2026 Aaryan Verma): packaging/windows/ui/ambient.js
import { assetBytes, hasAsset } from "../asset-library.ts";

interface Loop {
	sound: string;
	context: AudioContext;
	level: GainNode;
}

/** One background loop at a time, independent of the key sounds. */
export class AmbientPlayer {
	private current: Loop | null = null;

	constructor(private readonly changed: (error?: string) => void) {}

	get active(): boolean {
		return this.current !== null;
	}

	setVolume(value: number): void {
		const loop = this.current;
		loop?.level.gain.setTargetAtTime(value, loop.context.currentTime, 0.05);
	}

	stop(): void {
		const loop = this.current;
		if (!loop) return;
		this.current = null;
		void loop.context.close().catch(() => undefined);
		this.changed();
	}

	async play(sound: string, volume: number): Promise<void> {
		if (this.current?.sound === sound) return;
		this.stop();
		const name = `ambient-${sound}.ogg`;
		if (!hasAsset(name)) return;
		const context = new AudioContext();
		const loop: Loop = { sound, context, level: context.createGain() };
		this.current = loop;
		this.changed();
		try {
			if (context.state === "suspended") await context.resume();
			const buffer = await context.decodeAudioData(assetBytes(name));
			// Stopped or replaced while decoding: it must not start late.
			if (this.current !== loop) return;
			loop.level.gain.setValueAtTime(0, context.currentTime);
			loop.level.gain.linearRampToValueAtTime(volume, context.currentTime + 0.4);
			const source = context.createBufferSource();
			source.buffer = buffer;
			source.loop = true;
			source.connect(loop.level).connect(context.destination);
			source.start();
		} catch {
			if (this.current !== loop) return;
			this.current = null;
			void context.close().catch(() => undefined);
			this.changed("Couldn't play this sound. Check your audio device or try a different sound.");
		}
	}
}
