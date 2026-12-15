import { Directory, File, Paths } from 'expo-file-system';
import { parse } from 'valibot';
import { maxBytes, parseUpdate, Pointer, type Edition } from './content-update';
import type { Delivery } from './delivery';

const folderFor = (installed: Delivery) => new Directory(Paths.cache, `oremus-v1-${installed.base.slice(-16)}`);

async function verify(file: File, installed: Delivery, revision: number, sha256: string) {
	if (!file.size || file.size > maxBytes || await file.digest('SHA-256') !== sha256) throw new Error('Invalid update digest');
	return parseUpdate(await file.text(), installed, revision);
}

export async function cachedEdition(installed: Delivery): Promise<Edition | undefined> {
	const folder = folderFor(installed);
	if (!folder.exists) return;
	const candidates = folder.list().filter((file): file is File => file instanceof File && /^[1-9]\d{0,9}-[a-f0-9]{64}\.json$/.test(file.name));
	candidates.sort((left, right) => parseInt(right.name) - parseInt(left.name));
	for (const file of candidates) {
		try {
			return await verify(file, installed, parseInt(file.name), file.name.slice(-69, -5));
		} catch {
			continue;
		}
	}
}

export async function stageUpdate(installed: Delivery, current = 0) {
	const root = `${installed.base.slice(0, -16)}updates/v1/${installed.base.slice(-16)}`;
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), 30000);
	const folder = folderFor(installed);
	const temporary = new File(folder, 'update.part');
	try {
		const response = await fetch(`${root}/native.json`, { signal: controller.signal, headers: { 'Cache-Control': 'no-cache' } });
		if (response.status !== 200) return;
		const pointer = parse(Pointer, await response.json());
		if (pointer.revision <= current || Paths.availableDiskSpace < pointer.bytes) return;
		folder.create({ idempotent: true, intermediates: true });
		if (temporary.exists) temporary.delete();
		await File.downloadFileAsync(`${root}/${pointer.sha256}.json`, temporary, { signal: controller.signal });
		if (temporary.size !== pointer.bytes) throw new Error('Incomplete update');
		await verify(temporary, installed, pointer.revision, pointer.sha256);
		if (controller.signal.aborted) return;
		const target = new File(folder, `${pointer.revision}-${pointer.sha256}.json`);
		if (target.exists) target.delete();
		temporary.move(target);
		for (const file of folder.list()) {
			if (file instanceof File && file.name.endsWith('.json') && file.name !== target.name && parseInt(file.name) !== current) file.delete();
		}
	} finally {
		clearTimeout(timeout);
		const partial = new File(folder, 'update.part');
		if (partial.exists) partial.delete();
	}
}
