const COLUMNS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export function WeekSkeleton() {
	return (
		<div
			role='status'
			aria-busy='true'
			className='grid min-w-[720px] animate-pulse grid-cols-7 gap-2 rounded border-2 bg-card p-3'
		>
			{COLUMNS.map((column) => (
				<div key={column} className='flex flex-col gap-2'>
					<div className='h-8 rounded bg-muted' />
					<div className='h-24 rounded bg-muted' />
					<div className='h-40 rounded bg-muted' />
				</div>
			))}
		</div>
	);
}

export function PanelSkeleton() {
	return (
		<div role='status' aria-busy='true' className='flex animate-pulse flex-col gap-3 p-4'>
			<div className='h-6 w-40 rounded bg-muted' />
			<div className='h-16 rounded bg-muted' />
			<div className='h-16 rounded bg-muted' />
		</div>
	);
}
