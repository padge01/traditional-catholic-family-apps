import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { confined } from './media.js';

describe('media confinement', () => {
	const root = mkdtempSync(join(tmpdir(), 'oremus-media-'));
	const outside = mkdtempSync(join(tmpdir(), 'oremus-outside-'));
	mkdirSync(join(root, 'art'));
	writeFileSync(join(root, 'art', 'ok.jpg'), 'x');
	writeFileSync(join(outside, 'secret.jpg'), 'x');
	symlinkSync(join(outside, 'secret.jpg'), join(root, 'art', 'link.jpg'));
	writeFileSync(join(root, 'art', '.hidden.jpg'), 'x');

	it('serves files inside the media folder', () => {
		expect(confined(root, 'art/ok.jpg')).toMatch(/ok\.jpg$/);
	});

	it('refuses traversal, symlinks out, dotfiles and directories', () => {
		expect(confined(root, '../' + outside.split('/').pop() + '/secret.jpg')).toBeNull();
		expect(confined(root, 'art/link.jpg')).toBeNull();
		expect(confined(root, 'art/.hidden.jpg')).toBeNull();
		expect(confined(root, 'art')).toBeNull();
		expect(confined(root, 'art/missing.jpg')).toBeNull();
	});
});
