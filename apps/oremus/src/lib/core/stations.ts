/**
 * The 14 Traditional Stations of the Cross (Via Crucis) for families,
 * paired with Giovanni Domenico Tiepolo's 1747–1749 paintings in San Polo, Venice (worldwide PD).
 */
export interface Station {
	number: number;
	roman: string;
	title: string;
	scripture: string;
	reference: string;
	meditation: string;
	lookFor: string;
	prayer: string;
	art: string;
	artCredit: string;
}

export const STATION_VERSICLE = {
	enV: 'V. We adore Thee, O Christ, and we praise Thee.',
	enR: 'R. Because by Thy holy Cross Thou hast redeemed the world.',
	laV: 'V. Adorámus te, Christe, et benedícimus tibi.',
	laR: 'R. Quia per sanctam Crucem tuam redemísti mundum.'
} as const;

const CREDIT = 'Giandomenico Tiepolo · Via Crucis (1747–49), San Polo, Venice';

export const STATIONS: Station[] = [
	{
		number: 1,
		roman: 'I',
		title: 'Jesus Is Condemned to Death',
		scripture: 'Pilate therefore delivered Him to them to be crucified.',
		reference: 'St. John 19:16',
		meditation:
			'Jesus had never done a single wrong thing, yet He stood quietly and bravely when He was treated unfairly. He accepted this out of pure love for us.',
		lookFor: 'How calm and gentle Jesus looks while everyone around Him is shouting.',
		prayer: 'Jesus, help us to be gentle, truthful, and fair to everyone we meet.',
		art: 'station-01.jpg',
		artCredit: CREDIT
	},
	{
		number: 2,
		roman: 'II',
		title: 'Jesus Takes Up His Cross',
		scripture: 'And bearing His own cross, He went forth to that place which is called Calvary.',
		reference: 'St. John 19:17',
		meditation:
			'The wooden Cross was heavy and rough, yet Jesus wrapped His arms around it without complaining. When something is hard for us today, we can offer it to Jesus.',
		lookFor: 'The heavy beam of wood resting on Jesus’s shoulders as He begins the walk.',
		prayer: 'Lord Jesus, give us cheerful hearts when our chores or lessons feel heavy.',
		art: 'station-02.jpg',
		artCredit: CREDIT
	},
	{
		number: 3,
		roman: 'III',
		title: 'Jesus Falls the First Time',
		scripture: 'He was wounded for our iniquities, He was bruised for our sins.',
		reference: 'Isaias 53:5',
		meditation:
			'Jesus was tired and weak, and He stumbled under the weight of the Cross. Even when we make mistakes or fall down, Jesus shows us how to get back up and keep trying.',
		lookFor: 'Jesus bracing His hand against the stony ground to lift Himself up again.',
		prayer: 'Jesus, whenever we stumble or do wrong, help us say sorry and try again.',
		art: 'station-03.jpg',
		artCredit: CREDIT
	},
	{
		number: 4,
		roman: 'IV',
		title: 'Jesus Meets His Afflicted Mother',
		scripture: 'And thy own soul a sword shall pierce.',
		reference: 'St. Luke 2:35',
		meditation:
			'Along the crowded road, Jesus saw Mama Mary waiting for Him. Even though Mary’s heart was full of sorrow, her loving eyes gave Jesus comfort and strength.',
		lookFor: 'Our Lady reaching out gently toward her Son through the crowd.',
		prayer: 'Mama Mary, teach us to love our family and comfort anyone who is sad.',
		art: 'station-04.jpg',
		artCredit: CREDIT
	},
	{
		number: 5,
		roman: 'V',
		title: 'Simon of Cyrene Helps Jesus Carry His Cross',
		scripture: 'And they laid hold of one Simon of Cyrene, and laid the cross on him to carry after Jesus.',
		reference: 'St. Luke 23:26',
		meditation:
			'Simon was walking home from the fields when he was asked to help carry Jesus’s Cross. What a gift it is to help someone who needs a hand—whenever we help others, we help Jesus!',
		lookFor: 'Strong Simon stepping behind Jesus to lift the heavy end of the Cross.',
		prayer: 'Jesus, give us quick eyes and eager hands to help our brothers, sisters, and friends.',
		art: 'station-05.jpg',
		artCredit: CREDIT
	},
	{
		number: 6,
		roman: 'VI',
		title: 'Veronica Wipes the Face of Jesus',
		scripture: 'My heart hath said to Thee: My face hath sought Thee: Thy face, O Lord, will I still seek.',
		reference: 'Psalm 26:8',
		meditation:
			'A brave, kind woman named Veronica stepped right through the crowd with a clean white cloth to gently wipe Jesus’s tired face. Jesus was so grateful that He left the picture of His holy Face upon her cloth.',
		lookFor: 'Veronica kneeling with her white linen cloth held carefully in her hands.',
		prayer: 'Lord Jesus, make us brave like Veronica to do small acts of kindness every day.',
		art: 'station-06.jpg',
		artCredit: CREDIT
	},
	{
		number: 7,
		roman: 'VII',
		title: 'Jesus Falls the Second Time',
		scripture: 'For I am ready for scourges: and my sorrow is continually before me.',
		reference: 'Psalm 37:18',
		meditation:
			'The hill was steep and Jesus fell a second time, harder than before. Yet His love for us was even stronger than His tiredness, so He rose once more and kept walking.',
		lookFor: 'The narrow city archway behind Jesus as He pushes onward up the hill.',
		prayer: 'Jesus, help us never to give up on being good, even when it takes extra tries.',
		art: 'station-07.jpg',
		artCredit: CREDIT
	},
	{
		number: 8,
		roman: 'VIII',
		title: 'Jesus Meets the Women of Jerusalem',
		scripture: 'Daughters of Jerusalem, weep not over Me; but weep for yourselves, and for your children.',
		reference: 'St. Luke 23:28',
		meditation:
			'Kind mothers and children along the street were crying because they saw how much Jesus was hurting. Even in His own pain, Jesus paused to speak lovingly and care about them.',
		lookFor: 'The mothers holding their little children close as Jesus turns to speak to them.',
		prayer: 'Lord Jesus, teach us to think of others even when we are having a hard day.',
		art: 'station-08.jpg',
		artCredit: CREDIT
	},
	{
		number: 9,
		roman: 'IX',
		title: 'Jesus Falls the Third Time',
		scripture: 'He humbled Himself, becoming obedient unto death.',
		reference: 'Philippians 2:8',
		meditation:
			'Almost at the top of the hill, Jesus fell one more time. Because He never gave up on the way to Calvary, we know He will never, ever give up on us.',
		lookFor: 'How close the hilltop is now—just a few more steps to finish His work of love.',
		prayer: 'Jesus, stay close beside us whenever we feel weak or tired, and carry us home.',
		art: 'station-09.jpg',
		artCredit: CREDIT
	},
	{
		number: 10,
		roman: 'X',
		title: 'Jesus Is Stripped of His Garments',
		scripture: 'They parted My garments amongst them; and upon My vesture they cast lots.',
		reference: 'Psalm 21:19',
		meditation:
			'At the top of the hill, Jesus gave up even His cloak, which His Mother had woven for Him. He kept nothing back for Himself so that we could have the riches of heaven.',
		lookFor: 'Jesus standing humbly and patiently while everything earthly is taken away.',
		prayer: 'Lord Jesus, help us to share freely and love God more than all our toys and things.',
		art: 'station-10.jpg',
		artCredit: CREDIT
	},
	{
		number: 11,
		roman: 'XI',
		title: 'Jesus Is Nailed to the Cross',
		scripture: 'Father, forgive them, for they know not what they do.',
		reference: 'St. Luke 23:34',
		meditation:
			'Jesus stretched out His arms wide on the Cross—wide enough to hold the whole world! And the very first thing He prayed was to ask God the Father to forgive everyone.',
		lookFor: 'Jesus’s open arms reaching out in love and forgiveness.',
		prayer: 'Jesus, teach our hearts to forgive quickly, just as You forgave from the Cross.',
		art: 'station-11.jpg',
		artCredit: CREDIT
	},
	{
		number: 12,
		roman: 'XII',
		title: 'Jesus Dies on the Cross',
		scripture: 'Father, into Thy hands I commend My spirit.',
		reference: 'St. Luke 23:46',
		meditation:
			'Jesus gave His own Mother Mary to be our Mother too, and then He bowed His head and offered His life to God the Father. By His Cross, Jesus opened the gates of heaven for us forever.',
		lookFor: 'The quiet sky above Calvary and Mary standing faithfully at the foot of the Cross.',
		prayer: 'Thank You, Jesus, for loving us so much. We love You with all our hearts.',
		art: 'station-12.jpg',
		artCredit: CREDIT
	},
	{
		number: 13,
		roman: 'XIII',
		title: 'Jesus Is Taken Down from the Cross',
		scripture: 'And Joseph taking the body, wrapped it up in a clean linen cloth.',
		reference: 'St. Matthew 27:59',
		meditation:
			'Jesus’s faithful friends gently lifted Him down and placed Him back into His Mother’s arms. Everything was still and peaceful now—His suffering was completely over.',
		lookFor: 'The gentle care of Mary and Jesus’s friends holding Him with deep reverence.',
		prayer: 'Our Lady of Sorrows, hold us close to Jesus and keep us faithful to Him always.',
		art: 'station-13.jpg',
		artCredit: CREDIT
	},
	{
		number: 14,
		roman: 'XIV',
		title: 'Jesus Is Laid in the Tomb',
		scripture: 'And laid it in his own new monument, which he had hewed out in a rock.',
		reference: 'St. Matthew 27:60',
		meditation:
			'Jesus was laid to rest in a quiet garden tomb, like a seed tucked safely into the earth. And we know the joyful secret: in three days, Easter morning will shine and Jesus will rise alive!',
		lookFor: 'The peaceful light falling across the garden tomb as everyone waits in hope for Easter.',
		prayer: 'Lord Jesus, fill our hearts with quiet hope as we wait for the joy of Your Resurrection. Amen.',
		art: 'station-14.jpg',
		artCredit: CREDIT
	}
];
