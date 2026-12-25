// Ported from Inkrail (MIT, (c) 2026 Aaryan Verma): packaging/windows/ui/desk.js
export interface Mechanism {
	label: string;
	colors: string[];
	trim: string;
	radius: number;
	rail: "steel" | "brass" | "charcoal";
}

export const mechanisms: Record<string, Mechanism> = {
	classic: { label: "Classic", colors: ["#e5e2d6", "#d2cfc4", "#b5b2a8"], trim: "#68705d", radius: 22, rail: "steel" },
	brushedSteel: { label: "Brushed steel", colors: ["#e2e7e6", "#b5bfbe", "#899594", "#c6cecc", "#677270"], trim: "#4d5b58", radius: 9, rail: "steel" },
	champagne: { label: "Champagne", colors: ["#f4e3b8", "#cdb580", "#ad8f54", "#d9c394", "#8a6d3c"], trim: "#725834", radius: 16, rail: "brass" },
	walnut: { label: "Walnut", colors: ["#927052", "#6f4d33", "#503320", "#6f4b32", "#382416"], trim: "#ceb57b", radius: 11, rail: "brass" },
	porcelain: { label: "Porcelain", colors: ["#fffef7", "#f1ede0", "#e5dfd0", "#f8f4e9", "#c6c0af"], trim: "#7d8d78", radius: 23, rail: "charcoal" },
	midnight: { label: "Midnight", colors: ["#4a504f", "#303635", "#222826", "#323837", "#151b19"], trim: "#cbb67c", radius: 8, rail: "charcoal" },
	roseQuartz: { label: "Rose quartz", colors: ["#fae7e6", "#e7bdbf", "#d19b9f", "#f0cbcc", "#a66f79"], trim: "#a07063", radius: 22, rail: "brass" },
	seaGlass: { label: "Sea glass", colors: ["#cce9dd", "#83b8a8", "#538e82", "#a8d0bd", "#34675f"], trim: "#c6dbd3", radius: 20, rail: "steel" },
	lavender: { label: "Lavender", colors: ["#eee5f5", "#c7b4d9", "#a18ab9", "#d4c2e5", "#7c6994"], trim: "#ece7eb", radius: 18, rail: "steel" },
	racingGreen: { label: "Racing green", colors: ["#5b7968", "#274e3c", "#18372a", "#3b614d", "#11281e"], trim: "#c7ac70", radius: 10, rail: "brass" },
	copper: { label: "Copper", colors: ["#f0c7a4", "#c68a60", "#9d5e3c", "#d59a73", "#6f412d"], trim: "#416f64", radius: 13, rail: "charcoal" },
	wildflower: { label: "Wildflower", colors: ["#fff7df", "#e9dfc1", "#d4c7a5", "#f4eacf", "#b4a685"], trim: "#657d61", radius: 21, rail: "brass" },
};
