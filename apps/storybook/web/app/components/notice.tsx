/** A short message in place of a page: something not found, or not there yet. */
export function Notice({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
	return (
		<main id="main" className="mx-auto flex max-w-xl flex-col items-center gap-3 px-4 py-16 text-center">
			<h1 className="font-heading text-[2.5rem] leading-none text-rubric">{title}</h1>
			<p className="text-lg text-muted-foreground">{text}</p>
			{children}
		</main>
	);
}
