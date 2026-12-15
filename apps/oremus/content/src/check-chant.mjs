import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PUBLIC_CHANT } from './chant.ts';

const digests = new Map(Object.entries({
	'angelus-bells': '576d57481343ebf355bda9f3ba16f0d11de60f1617ae40096b1c2e9ab6e60485',
	'chant-antiphona-et-magnificat': 'c458aab9dc5539065a9390c2d0385a9000919bd580beaf0ce0df9c40982f4d46',
	'chant-ave-maria': 'ae23c13b2263c73e43fbee8e5ffa8fb264c4b840d7bb982da517289a91ce33c7',
	'chant-deus-in-adjutorium-meum-intende': '897802d7656113b8ae07c9524a4ee2804452e3628bb3ee712e7cc4530d098fdb',
	'chant-kyrie-eleison': '14c4f7e1ddd78a459b4b5a2f3e000de1c0f0f054f3f23995e94b6f45009d17e8',
	'chant-oratio-de-s-v-pallotti': '50dd497d4ac507ede5ca51c021aac60c075bef150652fbda76dddc6e27782353',
	'chant-pater-noster': 'afacb394392c4efcb9b5717300c0603a06fed908868f96a6ced583913a45fd50',
	'chant-palestrina-salve': '7acd0a65b3e51651cb6739a95437fa603bfe991299411154d61115a727a37883',
	'chant-victoria-alma': '4b0aec43c019237fb3dafba468722ba2f8e1b8b850f550b0c72784ac32c344e9',
	'chant-set-our-lady': '34c55934cda616c135faa186e3c6a82af38fde17b7ab78fc8584bd53c936ce6f',
	'chant-set-blessed-sacrament': 'cff37ac5f2391cb148b72082bcbc070cbd3bc73bf3a55ab42336149beb715652',
	'chant-set-advent': '855b306750ee12b8dbc400f89198baee8e7ed0158d807e6629d55ef6044698fe',
	'chant-set-o-antiphons': 'dfd89a20fe80e6a340848e0bab1085fd6421eb7bb26041dc56df47a1d5bd9906',
	'chant-set-christmas': '196284bb4b5705f9cab60aa23bdd2513109dd5e982773d0b83e2ea596f168053',
	'chant-set-lent': '44b78da7143cb8f14a0445c053c63981b1781deb2b3bdae41defc992a664d7fc',
	'chant-set-easter': '3a43a6758cb4700d10819e02c3a09d1bba18052c1700bd915ad9d548423aed5c',
	'chant-set-holy-ghost': '8e098d21aa608d3d8c1b9c46c2e14e85fe55f4e0d6e20cdef1dc6a3a2821a119',
	'chant-set-praise': 'ae151d8edff0210f9edc19719d4e091bed5ad544c246db079fc66070ebf0f00a',
	'rosary-joyful': 'e14e343c4a702002de29586bec99baf4ef447fb52673fd7d1ec3b93c08a8f7e8',
	'rosary-sorrowful': 'c0d994d88859f526e5872249c6ea67eec58f3fee5b94ca23b74bd413b7e3298d',
	'rosary-glorious': '2d5168acaeb128d2d7505afb6b8b9f72ea293760625b8f2279d6fbd18fe83baa',
	'rosary-gregorian': '379e6e2f1b37f45a3321f32865055ca94752b7e45eaef747f8c50b6cf491c1f5'
}).map(([name, hash]) => [`media/sounds/${name}.m4a`, hash]));

export function isPublicSound(path) {
	return digests.has(path);
}

export function checkChant(root) {
	const tracks = new Set(PUBLIC_CHANT.tracks.map((track) => track.file));
	const expectedTracks = [...digests.keys()].filter((file) => file.startsWith('media/sounds/chant-'));
	if (tracks.size !== expectedTracks.length || !expectedTracks.every((file) => tracks.has(file))) {
		throw new Error('Unverified public chant selection');
	}
	if (readFileSync(join(root, 'chant.json'), 'utf8') !== JSON.stringify(PUBLIC_CHANT)) {
		throw new Error('Unexpected public chant manifest');
	}
	checkSounds(root);
}

/** Every public recording is present and exactly the one checked in. */
export function checkSounds(root) {
	for (const [file, expected] of digests) {
		if (createHash('sha256').update(readFileSync(join(root, file))).digest('hex') !== expected) {
			throw new Error(`Unexpected public recording: ${file}`);
		}
	}
}
