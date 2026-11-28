import { error } from '@sveltejs/kit';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { Readable } from 'node:stream';
import type { RequestHandler } from './$types';
import { booksDir } from '#lib/server/books.js';

const ALLOWED = new Set(['storybook.apk', 'oremus.apk', 'bible-in-pictures.apk']);

export const GET: RequestHandler = ({ params }) => {
	const name = basename(params.file);
	if (!ALLOWED.has(name)) error(404, 'APK not found');
	const full = join(booksDir(), '_tv', name);
	if (!existsSync(full)) error(404, 'APK not uploaded yet');

	const stat = statSync(full);
	const body = Readable.toWeb(createReadStream(full)) as ReadableStream;
	return new Response(body, {
		headers: {
			'content-type': 'application/vnd.android.package-archive',
			'content-disposition': `attachment; filename="${name}"`,
			'content-length': String(stat.size),
			'cache-control': 'no-cache'
		}
	});
};
