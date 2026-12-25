/** Replace the contents of an <svg> with parsed markup, without innerHTML. */
export function setSvg(host: SVGElement, markup: string): void {
	const parsed = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${markup}</svg>`, "image/svg+xml");
	host.replaceChildren(...Array.from(parsed.documentElement.childNodes, (node) => host.doc.importNode(node, true)));
}
