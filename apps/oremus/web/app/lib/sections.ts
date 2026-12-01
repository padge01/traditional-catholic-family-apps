/** Oremus's sections, in the order the header and menu show them. */
export const SECTIONS = [
	{ to: '/', label: 'Today' },
	{ to: '/rosary', label: 'Rosary' },
	{ to: '/mass', label: 'Mass' },
	{ to: '/office', label: 'Office' },
	{ to: '/prayers', label: 'Prayers' },
	{ to: '/calendar', label: 'Calendar' }
];

/** The sections not built yet; each moves to its own route file when it is made. */
export const COMING = ['mass', 'office', 'prayers', 'calendar'];

/** Whether a section is built, so nothing leads to a page still being made except the sections' own names. */
export const isBuilt = (section: string) => !COMING.includes(section);
