/** A modal is open (a native <dialog> or a bits-ui Dialog): page-level arrow keys leave it alone. */
export function dialogOpen(): boolean {
	return Boolean(document.querySelector('dialog[open], [role="dialog"][data-state="open"]'));
}
