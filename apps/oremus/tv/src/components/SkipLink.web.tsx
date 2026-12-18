/** The first press of Tab offers a way past the header, straight to the page. */
export function SkipLink() {
	return (
		<a href="#main" className="sr-only z-50 rounded bg-background px-4 py-2 font-sans text-foreground focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:outline focus:outline-2 focus:outline-ring"
			onClick={event => { event.preventDefault(); document.getElementById('main')?.focus(); }}>
			Skip to the page
		</a>
	);
}
