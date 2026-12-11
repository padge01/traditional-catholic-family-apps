/**
 * Which stand-in pictures may show on a saint's day that has no picture of its own. A stand-in is one of the library's
 * pictures of a kind of saint (the holy martyrs, the holy virgins, the confessors) or of all the saints; it must be of
 * the right kind: no women martyrs on a bishop's day, no martyrs on a saint who was not one, no confessors on a queen.
 * A saint's day never shows a picture that names another saint, nor the betrayal of Our Lord.
 */

export type SaintKind = { woman: boolean; man: boolean; martyr: boolean; virgin: boolean };

/** Women whose title in the Ordo does not say Virgin, Widow, Queen or Penitent. */
const WOMEN = /\b(Perpetua|Felicity|Felicitas|Symphorosa|Anastasia|Rufina|Secunda|Domitilla|Susanna|Emerentiana|Monica|Anne|Martha|Praxedes|Pudentiana|Prisca|Petronilla|Christina|Frances|Angela|Juliana|Bibiana|Martina|Agatha|Agnes|Cecilia|Lucy|Barbara|Catherine|Teresa|Thérèse|Clare|Rose|Scholastica|Gertrude|Hedwig|Birgitta|Elizabeth|Margaret|Jeanne-Françoise|Mary Magdalene|Marguerite-Marie)\b/;
const MEN = /\b(Pope|Bishop|Abbot|Confessor|King|Emperor|Duke|Priest|Deacon|Monk|Hermit|Doctor|Brothers|Founders)\b|\bSts?\. (Peter|Paul|John|James|Francis|Anthony|Joseph|Lawrence|Stephen|Vincent|Nereus|Nazarius|Gervase|Cyril|Fabian|Cosmas|Processus|Felix|Timothy|Ignatius|Polycarp)\b/;

/** The kind of saint (or saints) a feast is kept for, from its name in the Ordo. */
export function saintKind(name: string): SaintKind {
	// Our Lady named in a saint's title ("Spouse of the Blessed Virgin Mary", "of the Sorrowful Virgin") says nothing
	// about the saint.
	const feast = name.replace(/\b(Blessed|Sorrowful) Virgin( Mary)?\b/g, '');
	const woman = /\b(Virgins?|Widow|Queen|Penitent|Matron)\b/.test(feast) || WOMEN.test(feast);
	const man = MEN.test(feast) || !woman;
	// The apostles all died for Christ, St. John alone excepted.
	const martyr = /\bMartyrs?\b/.test(feast) || (/\bApostles?\b/.test(feast) && !/\bSt\. John\b/.test(feast));
	return { woman, man, martyr, virgin: /\bVirgins?\b/.test(feast) };
}

/** The library's pictures of a kind of saint, by id, and who each may stand in for. */
export const KIND_PICTURES: Record<string, (k: SaintKind) => boolean> = {
	'389': (k) => k.woman && !k.man && k.martyr, // Female Martyrs and Saints Worshipping the Lamb
	'392': (k) => k.man && !k.woman && k.martyr, // Male Martyrs and Saints Worshipping the Lamb
	'163': (k) => k.man && !k.woman && k.martyr, // The Holy Martyrs: men
	'414': (k) => k.martyr, // All Holy Martyrs: men and women
	'171': (k) => k.virgin && !k.man, // The Holy Virgins
	'166': (k) => k.man && !k.woman && !k.martyr, // The Holy Confessors: popes, bishops, monks
	'412': (k) => k.man && !k.woman && !k.martyr, // The Confessor Saints: bishops
	'486': () => true, // All Saints
	'303': () => true, // God amid All the Saints
	'145': () => true, // The Trinity and All Saints
	'274': () => true // Paradise
};

/** A saint's day, as the Ordo names it: "St. …", "Sts. …", "Seven Brothers …", "Seven Holy Founders …". */
export const isSaintsDay = (feast: string, kind: string) => kind === 'festum' && /^(Sts?\.|Seven (Brothers|Holy Founders))/.test(feast);

/** Why a picture may not show on this saint's day, or undefined when it may. */
export function standInFault(id: string, title: string, feast: string): string | undefined {
	// "Saint John on Patmos" names a saint; "Martyrs and Saints Worshipping the Lamb" does not.
	const named = /\bSaints? (?!Worshipping\b)([A-Z][a-zé]+)(?: and ([A-Z][a-zé]+))?/.exec(title);
	if (named && ![named[1], named[2]].some((n) => n && feast.includes(n))) return `names ${named[0]}`;
	if (/Judas|Denial|Betrayal|Arrest of Christ/.test(title)) return 'shows the betrayal of Our Lord';
	const fits = KIND_PICTURES[id];
	if (fits && !fits(saintKind(feast))) return 'a stand-in of the wrong kind';
	return undefined;
}
