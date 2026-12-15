import type { RosarySetId } from './mysteries.ts';

/**
 * Ten points of meditation for each mystery, printed one for each Hail Mary in "The Rosary of
 * the Blessed Virgin Mary; with prayers and points of meditation. Adapted for the use of members of the Living Rosary"
 * (Archconfraternity of the Living Rosary, 1870; public domain; archive.org/details/RosaryOfTheBlessedVirginMary). The
 * same points are reprinted in "The Holy Rosary Illustrated" (Philadelphia, 1894, with the approbation of Archbishop
 * Ryan). Word for word from the 1870 booklet; only the scan's misreadings are corrected and the quotation marks set.
 */
export const POINTS_SOURCE = 'Points of meditation from The Rosary of the Blessed Virgin Mary, for the Living Rosary (1870)';

export const POINTS: Record<RosarySetId, string[][]> = {
	joyful: [
		[
			'The most Holy Trinity consents to the Incarnation of Jesus Christ.',
			'Mary is chosen to be the Mother of the Incarnate Word.',
			'The Angel Gabriel announces that happiness to Mary.',
			'Mary prays in her holy solitude.',
			'The Angel salutes her, saying, “Hail Mary, full of grace, the Lord is with thee.”',
			'Mary is troubled at the sight and speech of the Angel.',
			'The Angel says, “Fear not, Mary, thou shalt conceive by the power of the Holy Ghost.”',
			'Mary answers, “Behold the handmaid of the Lord, be it done unto me according to thy word.”',
			'The Holy Ghost overshadows her.',
			'And the Word was made Flesh, and dwelt among us.'
		],
		[
			'Mary, with great humility and charity, goes to visit her cousin St. Elisabeth.',
			'Mary guided by the Holy Ghost, and accompanied by the holy angels.',
			'Mary crosses the mountains in haste.',
			'Mary is received with great joy by her cousin, St. Elisabeth.',
			'St. John is sanctified in his mother’s womb.',
			'St. Elisabeth says, “Blessed is the Fruit of thy womb.”',
			'Mary replies, “My soul doth magnify the Lord.”',
			'Elisabeth exclaims, “Whence is this to me, that the Mother of my Lord should come to visit me?”',
			'The house of Zacharias supremely blessed by the visits of Jesus and Mary.',
			'Mary serves her cousin in all humble offices for the space of three months.'
		],
		[
			'Mary gives birth to a Child, and remains a Virgin.',
			'Mary gives birth to Jesus, and wraps Him in swaddling clothes.',
			'Mary contemplates Jesus with love and astonishment.',
			'Mary embraces Jesus, and presses Him to her heart.',
			'Mary feeds Jesus with her Virginal milk.',
			'Mary lays Jesus in a manger that Joseph had prepared.',
			'Jesus lies in a manger between an ox and an ass.',
			'The angels sing, “Glory to God in the highest, on earth peace to men of good will.”',
			'The shepherds come to visit the Child Jesus.',
			'The Magi come to adore the Holy Child, and offer Him presents.'
		],
		[
			'Mary goes to the Temple to offer her Holy Child.',
			'Jesus and Mary submit to the law.',
			'The way from Nazareth to Jerusalem is long and difficult.',
			'Mary carries the Child Jesus in her arms.',
			'Mary continues her journey, pondering all these things in her heart.',
			'Mary offers Jesus in the Temple.',
			'Mary redeems Jesus at the ransom appointed for the poor.',
			'Anna rejoices to see her prophecy fulfilled.',
			'The holy old man, Simeon, embraces Jesus with joy.',
			'Simeon says, “Lord, now lettest Thou Thy servant depart in peace.”'
		],
		[
			'Mary has lost her Beloved Child.',
			'Mary deprived of her only Treasure.',
			'Mary seeks Him with anxiety.',
			'Mary seeks Jesus in the streets and roads.',
			'Mary finds Jesus again after three days.',
			'Mary finds Jesus in the Temple.',
			'Jesus, twelve years old, teaches the doctors.',
			'Mary says, “Son, why hast Thou made us sorrowful?”',
			'Jesus returns with Mary and Joseph, and is obedient unto them.',
			'Mary preserves in her heart the sayings of Jesus.'
		]
	],
	sorrowful: [
		[
			'Jesus goes into the Garden of Olives.',
			'Jesus prays, lying prostrate on the ground.',
			'Jesus perseveres in His prayer.',
			'Jesus is sorrowful, even unto death.',
			'Jesus is bathed in a Sweat of Blood.',
			'Jesus submits His will to His Heavenly Father.',
			'Jesus warns His disciples to watch and pray.',
			'Jesus betrayed by Judas.',
			'Jesus is seized by His own creatures.',
			'Jesus cruelly bound, and dragged from one judge to another.'
		],
		[
			'Jesus is delivered to be scourged.',
			'Jesus is falsely accused.',
			'Jesus is stripped of his clothes.',
			'Jesus is naked in the hands of His executioners.',
			'Jesus is fastened to a pillar.',
			'Jesus is lashed with scourges.',
			'Jesus is bruised with clubs.',
			'The Flesh of Jesus is torn with points of lead.',
			'The Blood of Jesus flows down to the ground.',
			'They unfasten Jesus; He clothes Himself again.'
		],
		[
			'Jesus brought forth to be crowned with thorns.',
			'They prepare a crown of thorns for Jesus.',
			'They force the crown of thorns upon the Head of Jesus.',
			'The Head of Jesus is pierced on every side.',
			'The Blood flows from the Head of Jesus.',
			'The Forehead of Jesus is covered with Blood.',
			'The Eyes of Jesus are bathed in Tears.',
			'The Lips of Jesus are pale as death.',
			'Jesus is clothed in a purple garment, through derision.',
			'Jesus is cruelly mocked and derided: “Behold the Man!”'
		],
		[
			'Jesus condemned to be crucified.',
			'Jesus lovingly embraces His cross.',
			'Jesus carries His cross on His torn and wounded Shoulders.',
			'Jesus falls under the weight of His cross for our sins.',
			'Jesus, again loaded with His cross, meets His sorrowful Mother.',
			'Jesus leaves the impression of His Sacred Countenance on the veil of St. Veronica.',
			'Jesus says, “If these things are done in the green wood, what shall be done in the dry?”',
			'None can be found willing to carry the cross for Jesus.',
			'Jesus, loaded with His cross, falls at the foot of Calvary.',
			'Jesus, again loaded with His cross, ascends the hill of Calvary.'
		],
		[
			'Jesus is cruelly stretched upon the cross.',
			'His sacred Hands and Feet are pierced through with nails.',
			'Jesus is raised upon the cross, and His Blood flows in streams from all His Wounds.',
			'Jesus prays for His enemies.',
			'Jesus promises Paradise to the penitent thief.',
			'Jesus recommends St. John to His holy Mother.',
			'Jesus in His thirst is offered vinegar and gall.',
			'Jesus cries out, “My God, my God, why hast Thou forsaken Me?”',
			'Jesus says, “It is finished!”',
			'Jesus gives up His Spirit into the hands of God His Father.'
		]
	],
	glorious: [
		[
			'Jesus rises again the third day from the dead.',
			'Jesus conquers death and hell.',
			'Jesus consoles and delivers the Holy Fathers.',
			'Jesus rises gloriously.',
			'Jesus rejoices His Holy Mother.',
			'Jesus appears to Mary Magdalene.',
			'Jesus appears to Peter, and blesses him.',
			'The disciples at Emmaus say, “Did not our hearts burn within us, when He spoke to us?”',
			'Jesus appears in the midst of His disciples, and gives them His Peace.',
			'Jesus shows His Wounds to St. Thomas.'
		],
		[
			'The ascension of Jesus Christ.',
			'Jesus ascends into Heaven, by virtue of His own power.',
			'Jesus quits His beloved disciples.',
			'Jesus promises to remain with them for ever.',
			'Jesus promises them the Holy Ghost.',
			'As Jesus ascends, He blesses His disciples.',
			'Jesus opens Heaven to us.',
			'Jesus is seated at the right hand of God His Father.',
			'Jesus displays His Five Wounds, on our behalf, to His Heavenly Father.',
			'Jesus is our Mediator in Heaven.'
		],
		[
			'Jesus sends the Holy Ghost.',
			'Jesus sends the Comforter.',
			'Jesus sends fire upon the earth.',
			'The Holy Ghost inflames all hearts with His love.',
			'The Holy Ghost enlightens their minds.',
			'The Holy Ghost strengthens their hearts.',
			'The Holy Ghost gives the gift of tongues.',
			'The Holy Ghost distributes His gifts.',
			'Come, O Holy Ghost, and visit the hearts of Thy faithful.',
			'Come, Holy Ghost, enlighten our hearts with the fire of Thy divine love.'
		],
		[
			'Mary is assumed into Heaven.',
			'God the Father receives His well-beloved Daughter.',
			'Jesus receives His Holy Mother.',
			'The Holy Ghost receives His beloved Spouse.',
			'The Seraphims salute Mary.',
			'The Angels serve Mary.',
			'Mary rejoices all the Heavens.',
			'Mary is seated at the right hand of Jesus.',
			'Mary is our advocate in Heaven.',
			'Mary is our mother and mediatrix in Heaven.'
		],
		[
			'Mary gloriously crowned in Heaven.',
			'Mary crowned through her seraphic love.',
			'Mary crowned through her angelical purity.',
			'Mary crowned through her profound humility.',
			'Mary crowned through her perfect obedience.',
			'Mary crowned through her holy prudence.',
			'Mary crowned through her admirable patience.',
			'Mary crowned through her ardent gratitude.',
			'Mary crowned through her holy perseverance.',
			'Mary crowned in Heaven, above all Saints and Angels, with the honour due to the Mother of God.'
		]
	]
};

const standalonePointNumbers: Record<RosarySetId, number[][]> = {
	joyful: [
		[1, 2, 4, 6, 10],
		[3, 4, 5, 6, 7],
		[2, 3, 4, 6, 9, 10],
		[1, 4, 6, 9, 10],
		[4, 5, 7, 9, 10]
	],
	sorrowful: [
		[1, 2, 3, 4, 6, 7],
		[1, 2, 5, 6, 9],
		[4, 7, 8, 9, 10],
		[2, 4, 5, 9, 10],
		[4, 5, 6, 9, 10]
	],
	glorious: [
		[1, 2, 3, 5, 6, 7, 9, 10],
		[2, 6, 7, 8, 10],
		[1, 4, 7, 8, 9],
		[1, 2, 3, 4, 5, 7, 8, 9],
		[1, 2, 3, 4, 5, 7, 8, 9]
	]
};

export function meditationFor(set: RosarySetId, mystery: number, date: string): string {
	const choices = standalonePointNumbers[set][mystery];
	const day = Date.parse(`${date}T00:00:00Z`) / 86_400_000;
	const pointNumber = choices[(day + mystery) % choices.length];
	return POINTS[set][mystery][pointNumber - 1];
}
