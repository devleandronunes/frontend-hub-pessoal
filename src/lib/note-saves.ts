type Save = () => Promise<void>;

const pending = new Map<string, { timeout: ReturnType<typeof setTimeout>; save: Save }>();
const running = new Map<string, Promise<void>>();

function run(id: string, save: Save) {
	const next = (running.get(id) ?? Promise.resolve()).then(save).catch(() => {});
	running.set(id, next);
	return next;
}

export function flushSave(id: string) {
	const entry = pending.get(id);
	if (!entry) {
		return running.get(id) ?? Promise.resolve();
	}

	clearTimeout(entry.timeout);
	pending.delete(id);
	return run(id, entry.save);
}

export function scheduleSave(id: string, save: Save, delay: number) {
	const previous = pending.get(id);
	if (previous) {
		clearTimeout(previous.timeout);
	}

	pending.set(id, { save, timeout: setTimeout(() => void flushSave(id), delay) });
}
