/**
 * The Rosary's prayers in the language chosen: English, Latin, or Irish (Gaeilge). The recordings are in English and
 * Latin; Irish is read, line for line with the English (../irish-texts.ts).
 */
import { irishLine } from '../irish-prayers.ts';
import type { RosarySet } from './mysteries.ts';
import { PRAYER_LINES, type Lang, type PrayerId } from './script.ts';

export type RosaryLanguage = Lang | 'ga';
export type RosaryPrayerLine = { role: 'V' | 'R' | 'all'; text: string; language: RosaryLanguage };

/** A prayer's lines as the family says them, in one language. */
export function rosaryPrayer(id: PrayerId, language: RosaryLanguage): RosaryPrayerLine[] {
	return PRAYER_LINES[id].flatMap((line) => (line.role === 'title' ? [] : [{ role: line.role, text: line[language], language }]));
}

/** The name of a set of mysteries: in Irish when Irish is chosen, otherwise in English. */
export function setName(set: RosarySet, language: RosaryLanguage): string {
	return language === 'ga' ? irishLine('the-mysteries-set-names-and-announcements', set.name) : set.name;
}

/** Said once wherever the Rosary is shown in Irish: where its Irish comes from, and what stays in English. */
export const IRISH_ROSARY_NOTE =
	'The prayers in Irish come from printed prayer books, in modern spelling. Where none was found the Irish is our own translation: the mysteries’ names, the litanies of St Joseph, the Sacred Heart and the Precious Blood, the end of the Litany of Our Lady, and “O Lord, grant us priests”. Meditations and notes stay in English.';
