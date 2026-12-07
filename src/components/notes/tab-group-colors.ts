// Group colors come from the hub palette (supernova, ripe-lemon, tuatara). The class names are
// written out in full so Tailwind can see them.
export const TAB_GROUP_COLORS = [
	{ id: 'yellow', label: 'Yellow', bg: 'bg-supernova-300', bar: 'border-t-supernova-300' },
	{ id: 'amber', label: 'Amber', bg: 'bg-supernova-500', bar: 'border-t-supernova-500' },
	{ id: 'orange', label: 'Orange', bg: 'bg-supernova-600', bar: 'border-t-supernova-600' },
	{ id: 'lemon', label: 'Lemon', bg: 'bg-ripe-lemon-200', bar: 'border-t-ripe-lemon-200' },
	{ id: 'silver', label: 'Silver', bg: 'bg-tuatara-300', bar: 'border-t-tuatara-300' },
	{ id: 'graphite', label: 'Graphite', bg: 'bg-tuatara-500', bar: 'border-t-tuatara-500' },
] as const;

export type TabGroupColor = (typeof TAB_GROUP_COLORS)[number]['id'];

export const DEFAULT_TAB_GROUP_COLOR: TabGroupColor = 'yellow';

export function isTabGroupColor(value: unknown): value is TabGroupColor {
	return TAB_GROUP_COLORS.some((color) => color.id === value);
}

export function tabGroupColor(id: TabGroupColor) {
	return TAB_GROUP_COLORS.find((color) => color.id === id) ?? TAB_GROUP_COLORS[0];
}
