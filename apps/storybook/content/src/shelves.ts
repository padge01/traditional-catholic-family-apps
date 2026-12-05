/** Which shelf each book goes on, from the rules in shelves.json. */
import * as v from 'valibot';

const Match = v.union([
	v.strictObject({ slugPrefix: v.pipe(v.string(), v.nonEmpty()) }),
	v.strictObject({ slugPrefixes: v.pipe(v.array(v.pipe(v.string(), v.nonEmpty())), v.minLength(1)) }),
	v.strictObject({ author: v.pipe(v.string(), v.nonEmpty()) }),
	v.strictObject({ slugs: v.pipe(v.array(v.string()), v.minLength(1)) }),
	v.strictObject({ rest: v.literal(true) })
]);

export const ShelfRules = v.pipe(
	v.strictObject({
		$comment: v.optional(v.string()),
		shelves: v.pipe(
			v.array(v.strictObject({ id: v.string(), label: v.string(), by: v.optional(v.string()), match: Match })),
			v.minLength(1)
		),
		first: v.array(v.string())
	}),
	v.check((r) => r.shelves.filter((s) => 'rest' in s.match).length === 1, 'exactly one shelf takes the rest'),
	v.check((r) => 'rest' in r.shelves.at(-1)!.match, 'the shelf that takes the rest comes last'),
	v.check((r) => new Set(r.shelves.map((s) => s.id)).size === r.shelves.length, 'shelf ids are unique')
);
export type ShelfRules = v.InferOutput<typeof ShelfRules>;

type Shelvable = { slug: string; author: string };

export function shelfOf(book: Shelvable, rules: ShelfRules): string {
	const found = rules.shelves.find(({ match: m }) =>
		'slugPrefix' in m
			? book.slug.startsWith(m.slugPrefix)
			: 'slugPrefixes' in m
				? m.slugPrefixes.some((p) => book.slug.startsWith(p))
				: 'author' in m
					? book.author === m.author
					: 'slugs' in m
						? m.slugs.includes(book.slug)
						: true
	);
	return found!.id; // the last shelf matches everything
}

/** The shelves that hold at least one book, in order, each with its books' slugs in shelf order. */
export function arrange(books: (Shelvable & { shelf: string })[], rules: ShelfRules) {
	const rank = (slug: string) => {
		const i = rules.first.indexOf(slug);
		return i === -1 ? rules.first.length : i;
	};
	return rules.shelves
		.map(({ id, label, by }) => ({
			id,
			label,
			...(by ? { by } : {}),
			books: books
				.filter((b) => b.shelf === id)
				.map((b) => b.slug)
				.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
		}))
		.filter((s) => s.books.length > 0);
}
