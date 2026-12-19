import { addRoute, problem } from './router';
import { type MockState, type MockTask, newId } from './state';

const STATUSES = ['Todo', 'InProgress', 'Done'];

function validate(state: MockState, body: Record<string, unknown>) {
	const title = String(body.title ?? '').trim();
	const noteId = (body.noteId as string | null | undefined) ?? null;

	if (!title) {
		return { error: problem('NotEmptyValidator') };
	}

	if (noteId && !state.notes.some((note) => note.id === noteId)) {
		return { error: problem('task_note_not_found') };
	}

	return { title, noteId, description: String(body.description ?? '') };
}

addRoute('GET', '/tasks', ({ state }) => ({
	status: 200,
	body: [...state.tasks].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
}));

addRoute('GET', '/tasks/:id', ({ state, params }) => {
	const task = state.tasks.find((candidate) => candidate.id === params.id);
	return task ? { status: 200, body: task } : problem('not_found', 404);
});

addRoute('POST', '/tasks', ({ state, body }) => {
	const input = validate(state, body);

	if ('error' in input && input.error) {
		return input.error;
	}

	const now = new Date().toISOString();
	const task: MockTask = {
		id: newId(state, 'task'),
		title: String(input.title),
		description: String(input.description),
		status: 'Todo',
		noteId: input.noteId ?? null,
		createdAt: now,
		updatedAt: now,
	};
	state.tasks.push(task);
	return { status: 201, body: task };
});

addRoute('PUT', '/tasks/:id', ({ state, params, body }) => {
	const task = state.tasks.find((candidate) => candidate.id === params.id);

	if (!task) {
		return problem('not_found', 404);
	}

	const input = validate(state, body);

	if ('error' in input && input.error) {
		return input.error;
	}

	task.title = String(input.title);
	task.description = String(input.description);
	task.noteId = input.noteId ?? null;
	task.updatedAt = new Date().toISOString();
	return { status: 200, body: task };
});

addRoute('PATCH', '/tasks/:id/status', ({ state, params, body }) => {
	const task = state.tasks.find((candidate) => candidate.id === params.id);

	if (!task) {
		return problem('not_found', 404);
	}

	if (!STATUSES.includes(String(body.status))) {
		return problem('PredicateValidator');
	}

	task.status = body.status as MockTask['status'];
	task.updatedAt = new Date().toISOString();
	return { status: 200, body: task };
});

addRoute('GET', '/notes/tree', ({ state }) => ({
	status: 200,
	body: state.notes.map((note) => ({
		id: note.id,
		name: note.title,
		type: 'note',
		isPinned: false,
		children: [],
	})),
}));

addRoute('GET', '/notes/:id', ({ state, params }) => {
	const note = state.notes.find((candidate) => candidate.id === params.id);

	return note
		? {
				status: 200,
				body: {
					id: note.id,
					title: note.title,
					content: '',
					tags: [],
					isPinned: false,
					folderId: null,
					createdAt: '2026-12-01T12:00:00Z',
					updatedAt: '2026-12-01T12:00:00Z',
				},
			}
		: problem('not_found', 404);
});
