const CODE = /(^[ \t]*(?:```|~~~)[\s\S]*?^[ \t]*(?:```|~~~)[ \t]*$|`[^`\n]*`)/m;

type UnsupportedItem = 'frontMatter' | 'htmlComments' | 'htmlTags' | 'footnotes';

const UNSUPPORTED: [RegExp, UnsupportedItem][] = [
	[/<!--/, 'htmlComments'],
	[/<\/?[A-Za-z][^>\n]*>|<[!?]/, 'htmlTags'],
	[/\[\^[^\]\n]+\]/, 'footnotes'],
];

const FRONT_MATTER = /^---\n(?:[\w-]+:.*\n|[ \t]*-.*\n)+---(?:\n|$)/;

function splitCode(markdown: string) {
	return markdown.split(new RegExp(CODE.source, 'gm'));
}

export function findUnsupportedMarkdown(markdown: string): UnsupportedItem[] {
	const normalized = markdown.replace(/\r\n/g, '\n');
	const text = splitCode(normalized)
		.filter((_part, index) => index % 2 === 0)
		.join(' ');
	const found = UNSUPPORTED.filter(([pattern]) => pattern.test(text)).map(([, label]) => label);

	return FRONT_MATTER.test(normalized) ? ['frontMatter', ...found] : found;
}

export function restorePlainSymbols(markdown: string) {
	return splitCode(markdown)
		.map((part, index) =>
			index % 2 === 1
				? part
				: part
						.replace(/&lt;(?![A-Za-z/!?])/g, '<')
						.replace(/(?<!^[ \t>]*(?:(?:[*+-]|\d+\.)[ \t]+)?|&lt;[A-Za-z/!?][^\n]*?)&gt;/gm, '>')
						.replace(/&amp;(?![#A-Za-z0-9]+;)/g, '&'),
		)
		.join('');
}
