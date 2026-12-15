import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PUBLIC_CHANT } from './chant.ts';

const digests = new Map(Object.entries({
	'angelus-bells': 'c9cbca087dd623ed9dbe4d05cb14892c5e4be1df6b93b0472b55048fd7156949',
	'chant-antiphona-et-magnificat': '9a4d2fad927057c4597d310d3648e857b467fc6e554cc1cee3ce4214eed466d7',
	'chant-ave-maria': 'f96302632df9bc388c29c6513214a50ccea3a74fa9901827b10a2e9abd081002',
	'chant-deus-in-adjutorium-meum-intende': 'db47af38eb996e6584d0dbca193315962d04395e5ff350101f3ef75410ff3264',
	'chant-kyrie-eleison': 'b2910458ad6530cb6cc702f669a166711f3c726d3468ca5935910a32deedc7af',
	'chant-oratio-de-s-v-pallotti': '5eb48a5b26a1876c538d8299c3d454fd10ec37bc33a8eef009200519417b2f36',
	'chant-pater-noster': 'c516ea8a1b7714f50f7b87a748736cbba7e4239b6f9657a9ba9276fdd2fb208c',
	'chant-set-our-lady': 'c96ccdd602dbe1e37f2ef595c4816a99655bdae00204feefe866249fb03a99cb',
	'chant-set-blessed-sacrament': 'd49c59aa45686d65ffd84b3dd10693deb64d4008fcbf3b10c7be4ab25848bccd',
	'chant-set-advent': 'dacec936f6cfd3d2f22603de5a28e138fbb2a9881189c463855ae095d0f7e089',
	'chant-set-o-antiphons': '727af3b6ef8695c7da013d22f67188df1cdc50aac99e93a5c0f97a2e14851730',
	'chant-set-christmas': 'acdf1deeef6838e756ed1468f7772591d57196d76aa139f9dbe27a050947c4c9',
	'chant-set-lent': '75cf96041a66ccc65e755df6060c642fdf491f30f0f04e0b2759bff26f930071',
	'chant-set-easter': '46e089520d11df14c46cffc9c27f18416c1e37e255d4ed587e423608c2977ee7',
	'chant-set-holy-ghost': '3293b54d356764507bf4a453298499071b7eafd573fe3265e80eafe2a6b02156',
	'chant-set-praise': '161263e8434b05018adb121b0b764565fc1f92091739d39d937381a3ff2ecc35',
	'rosary-joyful': 'f05a213e43491e7cb5f25ef8bbc86b565fb2e93a7cd2f4a51be3138ca3b7afc4',
	'rosary-sorrowful': '201924462841c403932ea08390735366e2819dd45da939e040b8625753e0444b',
	'rosary-glorious': 'f7d5d850583830c345cf75391367cdb8d416dbc76df1f4a0decb6f72388eb540'
}).map(([name, hash]) => [`media/sounds/${name}.mp3`, hash]));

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
	for (const [file, expected] of digests) {
		if (createHash('sha256').update(readFileSync(join(root, file))).digest('hex') !== expected) {
			throw new Error(`Unexpected public recording: ${file}`);
		}
	}
}
