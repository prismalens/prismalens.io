import { converter, parse } from 'culori';
import css from '../../../brand/signal.css?raw';

type RGB = [number, number, number];

// The card follows the dark theme in the Signal palette (design/GUIDELINES.md rule 8).
const dark = css.slice(css.indexOf("[data-theme='dark']"));
const toRgb = converter('rgb');

export function darkToken(name: string): RGB {
	const value = dark.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1];
	const rgb = value ? toRgb(parse(value)) : undefined;
	if (!rgb) throw new Error(`design token --${name} not found in the dark theme`);
	const channel = (c: number) => Math.round(Math.min(1, Math.max(0, c)) * 255);
	return [channel(rgb.r), channel(rgb.g), channel(rgb.b)];
}
