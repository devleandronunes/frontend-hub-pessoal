export function nextRoutineName(name: string): string {
	const match = /^(.*\s)([A-Z])$/.exec(name.trim());

	if (match?.[1] && match[2] && match[2] !== 'Z') {
		return `${match[1]}${String.fromCharCode(match[2].charCodeAt(0) + 1)}`;
	}

	const numbered = /^(.*\s)(\d+)$/.exec(name.trim());

	if (numbered?.[1] && numbered[2]) {
		return `${numbered[1]}${Number(numbered[2]) + 1}`;
	}

	return `${name.trim()} 2`;
}
