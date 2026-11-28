/** Supported languages in the SSPX 1962 Ordo Public API (https://ordo.fsspx.org/api/v1/languages). */
export const ORDO_LANGUAGES = [
	{ code: 'en', short: 'EN', name: 'English' },
	{ code: 'la', short: 'LA', name: 'Latine' },
	{ code: 'es', short: 'ES', name: 'Español' },
	{ code: 'fr', short: 'FR', name: 'Français' },
	{ code: 'it', short: 'IT', name: 'Italiano' },
	{ code: 'de', short: 'DE', name: 'Deutsch' },
	{ code: 'pt', short: 'PT', name: 'Português' },
	{ code: 'pl', short: 'PL', name: 'Polski' },
	{ code: 'nl', short: 'NL', name: 'Nederlands' }
] as const;

export type OrdoLang = (typeof ORDO_LANGUAGES)[number]['code'];

const VALID_LANGS = new Set<string>(ORDO_LANGUAGES.map((l) => l.code));

export function validOrdoLang(raw?: string | null): OrdoLang | null {
	return raw && VALID_LANGS.has(raw) ? (raw as OrdoLang) : null;
}

/** What the home server's /api/ordo-extras/[date] returns (see src/lib/server/ordoExtras.ts). */
export interface OrdoArt {
	title: string;
	/** One short sentence about the picture. */
	caption: string;
	/** Artist and collection, e.g. "Jean Fouquet · Chantilly, musée Condé". */
	credit: string;
	/** The home server's copy: /api/ordo-art/<date>. */
	src: string;
	width: number;
	height: number;
}

export interface OrdoExtras {
	date?: string;
	/** The Collect (Opening Prayer of Mass), plain text, keyed by SSPX API language code. */
	collect?: Partial<Record<OrdoLang, string>>;
	art?: OrdoArt;
}
