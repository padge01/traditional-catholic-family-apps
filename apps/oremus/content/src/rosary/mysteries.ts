/** The three sets of mysteries. */
export type RosarySetId = 'joyful' | 'sorrowful' | 'glorious';

export interface Mystery {
	number: number;
	title: string;
	fruit: string;
	lookFor: string;
	verse: string;
	/** The painting's file in media/rosary/, and its size in pixels (the build checks it), so its space is held before it loads. */
	art: string;
	w: number;
	h: number;
	artCredit: string;
}

export interface RosarySet {
	id: RosarySetId;
	name: string;
	days: string;
	recommendedTrack: string;
	mysteries: Mystery[];
}

export const ROSARY_SETS: Record<RosarySetId, RosarySet> = {
	joyful: {
		id: 'joyful',
		name: 'The Joyful Mysteries',
		days: 'Monday · Thursday · Sundays of Advent, Christmastide & after Epiphany',
		recommendedTrack: 'victoria-alma',
		mysteries: [
			{
				number: 1,
				title: 'The Annunciation',
				fruit: 'Humility',
				lookFor: 'Point to the angel’s great golden wings and Mary’s hands crossed over her heart.',
				verse: '“Behold the handmaid of the Lord; be it done to me according to thy word.” (Luke 1:38)',
				art: 'joyful-1-annunciation.jpg',
				w: 764,
				h: 650,
				artCredit: 'Fra Angelico · The Annunciation (Museo Diocesano, Cortona)'
			},
			{
				number: 2,
				title: 'The Visitation',
				fruit: 'Love of Neighbor',
				lookFor: 'See old Elizabeth kneel to greet Mary as they hold each other close.',
				verse: '“Blessed art thou among women, and blessed is the fruit of thy womb.” (Luke 1:42)',
				art: 'joyful-2-visitation.jpg',
				w: 848,
				h: 860,
				artCredit: 'Domenico Ghirlandaio · The Visitation'
			},
			{
				number: 3,
				title: 'The Nativity',
				fruit: 'Poverty of Spirit',
				lookFor: 'Can you point to tiny Baby Jesus glowing in the straw?',
				verse: '“And she brought forth her firstborn son, and wrapped him up in swaddling clothes.” (Luke 2:7)',
				art: 'joyful-3-nativity.jpg',
				w: 1280,
				h: 1052,
				artCredit: 'Gerard van Honthorst · Adoration of the Shepherds'
			},
			{
				number: 4,
				title: 'The Presentation in the Temple',
				fruit: 'Obedience',
				lookFor: 'Look how gently Simeon cradles Baby Jesus in the Temple.',
				verse: '“A light to the revelation of the Gentiles, and the glory of thy people Israel.” (Luke 2:32)',
				art: 'joyful-4-presentation.jpg',
				w: 920,
				h: 1300,
				artCredit: 'Fra Angelico · Presentation in the Temple'
			},
			{
				number: 5,
				title: 'The Finding in the Temple',
				fruit: 'Joy in Finding Jesus',
				lookFor: 'See all the wise old men listening closely to young Jesus.',
				verse: '“Did you not know, that I must be about my Father’s business?” (Luke 2:49)',
				art: 'joyful-5-finding.jpg',
				w: 998,
				h: 720,
				artCredit: 'Heinrich Hofmann · Christ among the Doctors (Hamburger Kunsthalle)'
			}
		]
	},
	sorrowful: {
		id: 'sorrowful',
		name: 'The Sorrowful Mysteries',
		days: 'Tuesday · Friday · Sundays of Septuagesima & Lent',
		recommendedTrack: 'stabat-mater',
		mysteries: [
			{
				number: 1,
				title: 'The Agony in the Garden',
				fruit: 'Sorrow for Sin',
				lookFor: 'Look at the bright angel kneeling right beside Jesus in the garden.',
				verse: '“Not my will, but thine be done.” (Luke 22:42)',
				art: 'sorrowful-1-agony.jpg',
				w: 1280,
				h: 1534,
				artCredit: 'Carl Bloch · Gethsemane'
			},
			{
				number: 2,
				title: 'The Scourging at the Pillar',
				fruit: 'Purity',
				lookFor: 'Notice how calm and patient Jesus stays for our sake.',
				verse: '“By his bruises we are healed.” (Isaias 53:5)',
				art: 'sorrowful-2-scourging.jpg',
				w: 1280,
				h: 1831,
				artCredit: 'William-Adolphe Bouguereau · The Flagellation'
			},
			{
				number: 3,
				title: 'The Crowning with Thorns',
				fruit: 'Courage',
				lookFor: 'Remember to tell Jesus: “You are my King, and I love You!”',
				verse: '“Hail, King of the Jews.” (Matthew 27:29)',
				art: 'sorrowful-3-crowning.jpg',
				w: 1280,
				h: 971,
				artCredit: 'Caravaggio · The Crowning with Thorns'
			},
			{
				number: 4,
				title: 'The Carrying of the Cross',
				fruit: 'Patience',
				lookFor: 'Jesus has fallen under the Cross. Can you see Our Lady reaching out her arms to Him?',
				verse: '“If any man will come after me, let him take up his cross and follow me.” (Matthew 16:24)',
				art: 'sorrowful-4-cross.jpg',
				w: 1280,
				h: 1775,
				artCredit: 'Raphael · Christ Falling on the Way to Calvary'
			},
			{
				number: 5,
				title: 'The Crucifixion',
				fruit: 'Perseverance',
				lookFor: 'Thank You, Jesus, for opening the gates of Heaven for us.',
				verse: '“Father, into thy hands I commend my spirit.” (Luke 23:46)',
				art: 'sorrowful-5-crucifixion.jpg',
				w: 1280,
				h: 1909,
				artCredit: 'Diego Velázquez · Cristo crucificado'
			}
		]
	},
	glorious: {
		id: 'glorious',
		name: 'The Glorious Mysteries',
		days: 'Wednesday · Saturday · Sundays of Eastertide & after Pentecost',
		recommendedTrack: 'marian-chant',
		mysteries: [
			{
				number: 1,
				title: 'The Resurrection',
				fruit: 'Faith',
				lookFor: 'Look at the bright golden light and the angels kneeling beside Jesus!',
				verse: '“He is not here, for he is risen, as he said.” (Matthew 28:6)',
				art: 'glorious-1-resurrection.jpg',
				w: 1000,
				h: 1400,
				artCredit: 'Carl Bloch · The Resurrection'
			},
			{
				number: 2,
				title: 'The Ascension',
				fruit: 'Hope',
				lookFor: 'See Jesus rising into the bright clouds while His friends look up in wonder!',
				verse: '“I go to prepare a place for you.” (John 14:2)',
				art: 'glorious-2-ascension.jpg',
				w: 1280,
				h: 1432,
				artCredit: 'John Singleton Copley · The Ascension'
			},
			{
				number: 3,
				title: 'The Descent of the Holy Ghost',
				fruit: 'Love of God',
				lookFor: 'Can you point to the bright white dove up at the top?',
				verse: '“And they were all filled with the Holy Ghost.” (Acts 2:4)',
				art: 'glorious-3-pentecost.jpg',
				w: 1280,
				h: 2779,
				artCredit: 'El Greco · Pentecost'
			},
			{
				number: 4,
				title: 'The Assumption of Mary',
				fruit: 'Grace of a Happy Death',
				lookFor: 'Look at Mary rising into the warm golden sky surrounded by angels!',
				verse: '“He that is mighty hath done great things to me.” (Luke 1:49)',
				art: 'glorious-4-assumption.jpg',
				w: 1280,
				h: 2409,
				artCredit: 'Veronese · Assumption of the Virgin'
			},
			{
				number: 5,
				title: 'The Coronation of Mary',
				fruit: 'Trust in Mary’s Intercession',
				lookFor: 'Can you spot the crown of flowers and the white dove shining above Mary?',
				verse: '“A woman clothed with the sun, and on her head a crown of twelve stars.” (Apocalypse 12:1)',
				art: 'glorious-5-coronation.jpg',
				w: 1280,
				h: 1704,
				artCredit: 'Diego Velázquez · Coronation of the Virgin'
			}
		]
	}
};
