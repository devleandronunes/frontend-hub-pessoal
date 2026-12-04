const CODE = /(^[ \t]*(?:```|~~~)[\s\S]*?^[ \t]*(?:```|~~~)[ \t]*$|`[^`\n]*`)/m;

const UNSUPPORTED: [RegExp, string][] = [
	[/<!--/, 'HTML comments'],
	[/<\/?[A-Za-z][^>\n]*>|<[!?]/, 'HTML tags or text between < and >'],
	[/\[\^[^\]\n]+\]/, 'footnotes'],
];

const FRONT_MATTER = /^---\n(?:[\w-]+:.*\n|[ \t]*-.*\n)+---(?:\n|$)/;

function splitCode(markdown: string) {
	return markdown.split(new RegExp(CODE.source, 'gm'));
}

export function findUnsupportedMarkdown(markdown: string) {
	const normalized = markdown.replace(/\r\n/g, '\n');
	const text = splitCode(normalized)
		.filter((_part, index) => index % 2 === 0)
		.join(' ');
	const found = UNSUPPORTED.filter(([pattern]) => pattern.test(text)).map(([, label]) => label);

	return FRONT_MATTER.test(normalized) ? ['a front matter block', ...found] : found;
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
