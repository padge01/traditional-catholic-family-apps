/**
 * Makes a smaller copy of a media folder, for the builds that carry their media inside them (the TV APK).
 *
 *   speech  (audio with one channel)   -> Opus at `speech` kbps
 *   music   (audio with two channels)  -> Opus at `music` kbps
 *   pictures (.jpg, .jpeg)             -> WebP at `picture` quality
 *   films   (.mp4, .m4v)               -> H.264 no taller than `filmHeight`, at x264 quality `film`
 *
 * Everything else is copied as it is. The app keeps asking for the original names (audio.mp3, p01.jpg); the
 * shell's server answers with the smaller file of the same name (LocalServer.java). Copies are kept in a
 * cache beside the originals and made again only when an original changes, so a second build is quick.
 *
 * Needs ffmpeg, ffprobe and cwebp on the PATH.
 */
import { execFile } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname, extname, join, relative } from 'node:path';
import { promisify } from 'node:util';

const exec = promisify(execFile);

export const COMPACT_DEFAULTS = { speech: 18, music: 48, picture: 80, film: 31, filmHeight: 720 };

const AUDIO = new Set(['.mp3', '.m4a', '.wav', '.ogg', '.opus']);
const PICTURE = new Set(['.jpg', '.jpeg']);
const FILM = new Set(['.mp4', '.m4v']);

/**
 * Returns the folder holding the smaller copy of `from`, making or refreshing it first.
 * `skip` names (at any depth) are left out, as in the bundle's own "exclude".
 */
export async function compactMedia(from, settings = {}, skip = []) {
	const s = { ...COMPACT_DEFAULTS, ...settings };
	const to = `${from.replace(/\/+$/, '')}.compact-s${s.speech}-m${s.music}-p${s.picture}-f${s.film}-${s.filmHeight}`;
	const files = walk(from, skip);
	const wanted = new Set();
	const jobs = [];
	for (const src of files) {
		const ext = extname(src).toLowerCase();
		const kind = AUDIO.has(ext) ? 'audio' : PICTURE.has(ext) ? 'picture' : FILM.has(ext) ? 'film' : 'copy';
		const rel = relative(from, src);
		const out = join(to, kind === 'audio' ? swap(rel, '.ogg') : kind === 'picture' ? swap(rel, '.webp') : rel);
		wanted.add(out);
		if (existsSync(out) && statSync(out).mtimeMs >= statSync(src).mtimeMs) continue;
		jobs.push({ src, out, kind });
	}
	// Drop copies whose original has gone.
	if (existsSync(to)) for (const f of walk(to, [])) if (!wanted.has(f)) rmSync(f);

	let done = 0;
	const next = async () => {
		for (let job = jobs.pop(); job; job = jobs.pop()) {
			mkdirSync(dirname(job.out), { recursive: true });
			// Written beside the final name and moved into place, so a stopped build never leaves half a file.
			const part = join(dirname(job.out), `.part-${process.pid}-${done++}${extname(job.out)}`);
			await convert(job, part, s);
			renameSync(part, job.out);
		}
	};
	const total = jobs.length;
	if (total) console.log(`[compact] ${total} of ${files.length} files to make smaller in ${to}`);
	await Promise.all(Array.from({ length: Math.min(availableParallelism(), 8) }, next));
	const size = (dir) => walk(dir, skip).reduce((n, f) => n + statSync(f).size, 0) / 1e6;
	console.log(`[compact] ${size(from).toFixed(0)} MB -> ${size(to).toFixed(0)} MB`);
	return to;
}

async function convert({ src, kind }, part, s) {
	if (kind === 'audio') {
		const { stdout } = await exec('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=channels', '-of', 'csv=p=0', src]);
		const speech = stdout.trim() === '1';
		await exec('ffmpeg', [
			'-v', 'error', '-y', '-i', src, '-vn', '-map_metadata', '-1',
			'-c:a', 'libopus', '-b:a', `${speech ? s.speech : s.music}k`, '-application', speech ? 'voip' : 'audio', '-f', 'ogg', part
		]);
	} else if (kind === 'picture') {
		await exec('cwebp', ['-quiet', '-q', String(s.picture), '-m', '5', src, '-o', part]);
	} else if (kind === 'film') {
		await exec('ffmpeg', [
			'-v', 'error', '-y', '-i', src, '-map_metadata', '-1',
			'-vf', `scale=-2:'min(${s.filmHeight},ih)'`, '-c:v', 'libx264', '-preset', 'slow', '-crf', String(s.film),
			'-profile:v', 'high', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '80k', '-movflags', '+faststart', '-f', 'mp4', part
		], { maxBuffer: 1 << 26 });
	} else {
		copyFileSync(src, part);
	}
	// A film that came out no smaller stays as it was.
	if (kind === 'film' && statSync(part).size >= statSync(src).size) copyFileSync(src, part);
}

const swap = (path, ext) => path.slice(0, path.length - extname(path).length) + ext;

function walk(dir, skip) {
	return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
		if (skip.includes(e.name) || e.name.startsWith('.')) return [];
		const full = join(dir, e.name);
		// Follows links: a media folder may be a link to where the files really live.
		return statSync(full).isDirectory() ? walk(full, skip) : [full];
	});
}
