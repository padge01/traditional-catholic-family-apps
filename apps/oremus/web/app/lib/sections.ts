/** Oremus's sections, in the order the header and menu show them. */
export const SECTIONS = [
	{ to: '/', label: 'Today' },
	{ to: '/rosary', label: 'Rosary' },
	{ to: '/mass', label: 'Mass' },
	{ to: '/office', label: 'Office' },
	{ to: '/prayers', label: 'Prayers' },
	{ to: '/calendar', label: 'Calendar' },
	{ to: '/about', label: 'About' }
];

export const isBuilt = (section: string) => SECTIONS.some(item => item.to === `/${section}`);
