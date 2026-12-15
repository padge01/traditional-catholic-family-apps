import type { RosarySetId } from './mysteries.ts';
import { POINTS } from './points.ts';

/**
 * What each decade opens with: one meditation and one line for the children, chosen by date (see `turnFor`), so the
 * family meets a different one each time it prays that mystery and the web, TV and Roku agree on the day's choice.
 *
 * A meditation is either one of the 1870 Living Rosary points, by its number in `POINTS` (only those that make sense
 * on their own), or a Douay-Rheims verse, or part of one, word for word with its reference. The children's lines are
 * our own words, kept to what the Gospels and the Church's long tradition tell.
 */
type Entry = number | { text: string; ref: string };

export interface Meditation {
	text: string;
	/** The verse's place in the Douay-Rheims Bible; the 1870 points have none. */
	ref?: string;
}

const MEDITATIONS: Record<RosarySetId, Entry[][]> = {
	joyful: [
		[
			1,
			2,
			{ text: 'The angel Gabriel was sent from God into a city of Galilee, called Nazareth.', ref: 'Luke 1:26' },
			4,
			5,
			6,
			{ text: 'Fear not, Mary, for thou hast found grace with God.', ref: 'Luke 1:30' },
			{ text: 'Behold thou shalt conceive in thy womb, and shalt bring forth a son; and thou shalt call his name Jesus.', ref: 'Luke 1:31' },
			{ text: 'The Holy Ghost shall come upon thee, and the power of the most High shall overshadow thee.', ref: 'Luke 1:35' },
			{ text: 'No word shall be impossible with God.', ref: 'Luke 1:37' },
			{ text: 'Behold a virgin shall be with child, and bring forth a son, and they shall call his name Emmanuel, which being interpreted is, God with us.', ref: 'Matthew 1:23' },
			10
		],
		[
			1,
			3,
			4,
			{ text: 'When Elizabeth heard the salutation of Mary, the infant leaped in her womb.', ref: 'Luke 1:41' },
			5,
			{ text: 'Elizabeth was filled with the Holy Ghost.', ref: 'Luke 1:41' },
			8,
			{ text: 'Blessed art thou that hast believed, because those things shall be accomplished that were spoken to thee by the Lord.', ref: 'Luke 1:45' },
			{ text: 'And Mary said: My soul doth magnify the Lord. And my spirit hath rejoiced in God my Saviour.', ref: 'Luke 1:46–47' },
			10
		],
		[
			{ text: 'A child is born to us, and a son is given to us.', ref: 'Isaias 9:6' },
			1,
			3,
			4,
			5,
			6,
			{ text: 'Fear not; for, behold, I bring you good tidings of great joy, that shall be to all the people.', ref: 'Luke 2:10' },
			{ text: 'This day, is born to you a Saviour, who is Christ the Lord, in the city of David.', ref: 'Luke 2:11' },
			8,
			{ text: 'The shepherds said one to another: Let us go over to Bethlehem.', ref: 'Luke 2:15' },
			9,
			{ text: 'Mary kept all these words, pondering them in her heart.', ref: 'Luke 2:19' },
			{ text: 'Where is he that is born king of the Jews? For we have seen his star in the east, and are come to adore him.', ref: 'Matthew 2:2' },
			10
		],
		[
			2,
			{ text: 'The Lord, whom you seek, and the angel of the testament, whom you desire, shall come to his temple.', ref: 'Malachias 3:1' },
			4,
			1,
			{ text: 'We have received thy mercy, O God, in the midst of thy temple.', ref: 'Psalm 47:10' },
			{ text: 'Behold there was a man in Jerusalem named Simeon, and this man was just and devout, waiting for the consolation of Israel.', ref: 'Luke 2:25' },
			9,
			10,
			{ text: 'They carried him to Jerusalem, to present him to the Lord.', ref: 'Luke 2:22' },
			{ text: 'My eyes have seen thy salvation.', ref: 'Luke 2:30' },
			{ text: 'A light to the revelation of the Gentiles, and the glory of thy people Israel.', ref: 'Luke 2:32' }
		],
		[
			1,
			{ text: 'The child Jesus remained in Jerusalem; and his parents knew it not.', ref: 'Luke 2:43' },
			4,
			{ text: 'You shall seek me, and shall find me: when you shall seek me with all your heart.', ref: 'Jeremias 29:13' },
			{ text: 'Seek ye the Lord, and be strengthened: seek his face evermore.', ref: 'Psalm 104:4' },
			5,
			{ text: 'All that heard him were astonished at his wisdom and his answers.', ref: 'Luke 2:47' },
			8,
			9,
			{ text: 'Children, obey your parents in all things: for this is well pleasing to the Lord.', ref: 'Colossians 3:20' },
			10,
			{ text: 'And Jesus advanced in wisdom, and age, and grace with God and men.', ref: 'Luke 2:52' }
		]
	],
	sorrowful: [
		[
			1,
			{ text: 'My soul is sorrowful even unto death: stay you here, and watch with me.', ref: 'Matthew 26:38' },
			2,
			3,
			{ text: 'There appeared to him an angel from heaven, strengthening him.', ref: 'Luke 22:43' },
			5,
			{ text: 'I looked for one that would grieve together with me, but there was none: and for one that would comfort me, and I found none.', ref: 'Psalm 68:21' },
			{ text: 'Could you not watch one hour with me?', ref: 'Matthew 26:40' },
			{ text: 'Watch ye, and pray that ye enter not into temptation. The spirit indeed is willing, but the flesh weak.', ref: 'Matthew 26:41' },
			8,
			{ text: 'Judas, dost thou betray the Son of man with a kiss?', ref: 'Luke 22:48' },
			9,
			{ text: 'The chalice which my Father hath given me, shall I not drink it?', ref: 'John 18:11' }
		],
		[
			1,
			2,
			{ text: 'Pilate took Jesus, and scourged him.', ref: 'John 19:1' },
			3,
			5,
			6,
			{ text: 'I am ready for scourges: and my sorrow is continually before me.', ref: 'Psalm 37:18' },
			{ text: 'He was offered because it was his own will, and he opened not his mouth.', ref: 'Isaias 53:7' },
			9,
			{ text: 'He was wounded for our iniquities, he was bruised for our sins: the chastisement of our peace was upon him, and by his bruises we are healed.', ref: 'Isaias 53:5' }
		],
		[
			{ text: 'The soldiers platting a crown of thorns, put it upon his head.', ref: 'John 19:2' },
			4,
			5,
			7,
			9,
			10,
			{ text: 'Jesus answered: My kingdom is not of this world.', ref: 'John 18:36' },
			{ text: 'Jesus answered: Thou sayest that I am a king.', ref: 'John 18:37' },
			{ text: 'In the name of Jesus every knee should bow, of those that are in heaven, on earth, and under the earth.', ref: 'Philippians 2:10' },
			{ text: 'KING OF KINGS, AND LORD OF LORDS.', ref: 'Apocalypse 19:16' }
		],
		[
			1,
			2,
			{ text: 'Bearing his own cross, he went forth to that place which is called Calvary, but in Hebrew Golgotha.', ref: 'John 19:17' },
			3,
			4,
			{ text: 'O all ye that pass by the way, attend, and see if there be any sorrow like to my sorrow.', ref: 'Lamentations 1:12' },
			{ text: 'They laid hold of one Simon of Cyrene, coming from the country; and they laid the cross on him to carry after Jesus.', ref: 'Luke 23:26' },
			6,
			{ text: 'Jesus turning to them, said: Daughters of Jerusalem, weep not over me; but weep for yourselves, and for your children.', ref: 'Luke 23:28' },
			{ text: 'My yoke is sweet and my burden light.', ref: 'Matthew 11:30' },
			{ text: 'God forbid that I should glory, save in the cross of our Lord Jesus Christ.', ref: 'Galatians 6:14' }
		],
		[
			1,
			2,
			3,
			{ text: 'Jesus said: Father, forgive them, for they know not what they do.', ref: 'Luke 23:34' },
			{ text: 'Pilate wrote a title also, and he put it upon the cross. And the writing was: JESUS OF NAZARETH, THE KING OF THE JEWS.', ref: 'John 19:19' },
			5,
			{ text: 'There stood by the cross of Jesus, his mother, and his mother’s sister, Mary of Cleophas, and Mary Magdalen.', ref: 'John 19:25' },
			{ text: 'When Jesus therefore had seen his mother and the disciple standing whom he loved, he saith to his mother: Woman, behold thy son.', ref: 'John 19:26' },
			7,
			8,
			9,
			{ text: 'One of the soldiers with a spear opened his side, and immediately there came out blood and water.', ref: 'John 19:34' },
			{ text: 'Greater love than this no man hath, that a man lay down his life for his friends.', ref: 'John 15:13' },
			{ text: 'God so loved the world, as to give his only begotten Son; that whosoever believeth in him, may not perish, but may have life everlasting.', ref: 'John 3:16' },
			{ text: 'And I, if I be lifted up from the earth, will draw all things to myself.', ref: 'John 12:32' }
		]
	],
	glorious: [
		[
			1,
			{ text: 'An angel of the Lord descended from heaven, and coming, rolled back the stone, and sat upon it.', ref: 'Matthew 28:2' },
			2,
			{ text: 'Why seek you the living with the dead?', ref: 'Luke 24:5' },
			6,
			{ text: 'Mary Magdalen cometh, and telleth the disciples: I have seen the Lord.', ref: 'John 20:18' },
			7,
			8,
			9,
			10,
			{ text: 'Thomas answered, and said to him: My Lord, and my God.', ref: 'John 20:28' },
			{ text: 'Blessed are they that have not seen, and have believed.', ref: 'John 20:29' },
			{ text: 'This is the day which the Lord hath made: let us be glad and rejoice therein.', ref: 'Psalm 117:24' },
			{ text: 'O death, where is thy victory? O death, where is thy sting?', ref: '1 Corinthians 15:55' }
		],
		[
			{ text: 'Go ye into the whole world, and preach the gospel to every creature.', ref: 'Mark 16:15' },
			{ text: 'Behold I am with you all days, even to the consummation of the world.', ref: 'Matthew 28:20' },
			2,
			6,
			{ text: 'God is ascended with jubilee, and the Lord with the sound of trumpet.', ref: 'Psalm 46:6' },
			{ text: 'This Jesus who is taken up from you into heaven, shall so come, as you have seen him going into heaven.', ref: 'Acts 1:11' },
			7,
			8,
			9,
			10,
			{ text: 'I will come again, and will take you to myself; that where I am, you also may be.', ref: 'John 14:3' },
			{ text: 'I will not leave you orphans, I will come to you.', ref: 'John 14:18' },
			{ text: 'Mind the things that are above, not the things that are upon the earth.', ref: 'Colossians 3:2' }
		],
		[
			{ text: 'Suddenly there came a sound from heaven, as of a mighty wind coming.', ref: 'Acts 2:2' },
			{ text: 'There appeared to them parted tongues as it were of fire, and it sat upon every one of them.', ref: 'Acts 2:3' },
			2,
			4,
			7,
			{ text: 'I will pour out of my Spirit upon all flesh.', ref: 'Acts 2:17' },
			8,
			{ text: 'The Paraclete, the Holy Ghost, whom the Father will send in my name, he will teach you all things.', ref: 'John 14:26' },
			{ text: 'The charity of God is poured forth in our hearts, by the Holy Ghost, who is given to us.', ref: 'Romans 5:5' },
			{ text: 'Thou shalt send forth thy spirit, and they shall be created: and thou shalt renew the face of the earth.', ref: 'Psalm 103:30' },
			{ text: 'The spirit of the Lord hath filled the whole world.', ref: 'Wisdom 1:7' },
			9
		],
		[
			2,
			3,
			4,
			{ text: 'Who is this that cometh up from the desert, flowing with delights, leaning upon her beloved?', ref: 'Canticle of Canticles 8:5' },
			6,
			7,
			{ text: 'Blessed art thou, O daughter, by the Lord the most high God, above all women upon the earth.', ref: 'Judith 13:23' },
			{ text: 'Eye hath not seen, nor ear heard, neither hath it entered into the heart of man, what things God hath prepared for them that love him.', ref: '1 Corinthians 2:9' },
			8,
			9
		],
		[
			{ text: 'Come from Libanus, my spouse, come from Libanus, come: thou shalt be crowned.', ref: 'Canticle of Canticles 4:8' },
			3,
			{ text: 'Thou art all fair, O my love, and there is not a spot in thee.', ref: 'Canticle of Canticles 4:7' },
			4,
			5,
			{ text: 'The queen stood on thy right hand, in gilded clothing.', ref: 'Psalm 44:10' },
			7,
			{ text: 'All the glory of the king’s daughter is within.', ref: 'Psalm 44:14' },
			{ text: 'Thou art the glory of Jerusalem, thou art the joy of Israel, thou art the honour of our people.', ref: 'Judith 15:10' },
			9,
			{ text: 'Be thou faithful until death: and I will give thee the crown of life.', ref: 'Apocalypse 2:10' },
			10
		]
	]
};

/** Five lines for small children for each mystery. */
export const CHILDREN_LINES: Record<RosarySetId, string[][]> = {
	joyful: [
		[
			'God sends the angel Gabriel down from Heaven to tell Mary she will be the Mother of His own Son!',
			'Mary says yes to God with her whole heart. We can say yes to God too, when our parents ask us to help.',
			'Mary is praying quietly at home when the angel comes. God loves to visit us when we pray.',
			'The angel greets Mary, “Hail, full of grace!” Every time we pray the Hail Mary, we say the angel’s own words.',
			'When Mary says yes, God’s Son becomes a tiny baby inside her, and God comes to live with us.'
		],
		[
			'Mary hurries over the hills to help her cousin Elizabeth, and they hug with great joy!',
			'When Mary says hello, baby John jumps for joy inside Elizabeth, because Jesus is near!',
			'Mary carries Baby Jesus hidden inside her everywhere she goes. We bring Jesus to others when we are kind.',
			'Mary stays about three months to help Elizabeth. Helping at home is a way to love Jesus.',
			'Mary is so happy that she sings a song to God: “My soul doth magnify the Lord!”'
		],
		[
			'Baby Jesus is born in a stable in Bethlehem, and Mary lays Him in a manger full of hay.',
			'Angels fill the night sky, singing, “Glory to God in the highest!”',
			'The shepherds hurry to see the Baby, and they kneel down to adore Him. We kneel to Jesus too.',
			'Jesus, the King of Heaven, is born poor and little, so that no one is ever afraid to come close to Him.',
			'Mary and Saint Joseph keep Baby Jesus warm and safe. Let’s make a warm place for Jesus in our hearts.'
		],
		[
			'Mary and Joseph carry Baby Jesus to the Temple, God’s house, to give Him to God.',
			'Old Simeon has waited a long time to see Jesus. He takes the Baby in his arms and thanks God with all his heart.',
			'Mary and Joseph bring two little doves as their gift to God.',
			'Holy Anna prays in the Temple day and night. She tells all who are waiting for the Savior about Baby Jesus.',
			'Mary and Joseph keep God’s law, even when it means a long walk. We can obey too, even when it is hard.'
		],
		[
			'After looking everywhere for three days, Mary and Joseph find twelve-year-old Jesus in the Temple!',
			'Mary and Joseph are so worried when Jesus is lost. They look and look until they find Him.',
			'The teachers in the Temple are amazed at how much twelve-year-old Jesus knows about God.',
			'Jesus goes home to Nazareth and obeys Mary and Joseph. When we obey our parents, we are like Jesus.',
			'If we ever feel far from Jesus, we can look for Him like Mary did. He is always waiting for us in church.'
		]
	],
	sorrowful: [
		[
			'In the quiet olive garden at night, Jesus prays to His Father, and a gentle angel comes to comfort Him.',
			'Jesus asks His friends to stay awake and pray with Him, but they fall asleep. We can keep Jesus company when we pray.',
			'Jesus is very sad, but He tells His Father, “Not my will, but thine be done.”',
			'Judas comes with soldiers carrying torches, and he gives Jesus a kiss to show them which one is Jesus.',
			'Jesus could stop the soldiers, but He lets them take Him, because He loves us so much.'
		],
		[
			'Jesus stays quiet and gentle like a little lamb, offering His pain out of great love for us.',
			'The soldiers tie Jesus to a pillar and hurt Him. Even then, Jesus loves them.',
			'Jesus suffers for our sins. When we do wrong, we can tell Him we are sorry and ask Him to help us do better.',
			'When something hurts, we can offer it to Jesus, just as He offered His pain for us.',
			'Pilate knows Jesus has done nothing wrong, but he is afraid of the crowd. Let’s ask Jesus to make us brave to do what is right.'
		],
		[
			'Mean soldiers give Jesus a crown of thorns, yet He is still our gentle, loving King of Heaven.',
			'The soldiers put a purple cloak on Jesus and make fun of Him. But He really is our King!',
			'Jesus says His kingdom is not of this world. Let’s ask Him to be the King of our hearts.',
			'If anyone laughs at us for loving Jesus, we can stay gentle and kind, just like Him.',
			'Jesus wears a crown of thorns so that one day we can share His glory in Heaven.'
		],
		[
			'Jesus carries His heavy wooden cross up the hill, and Our Lady stays close to Him along the way.',
			'Jesus falls under the heavy cross, but He gets up again and keeps going. When we fall, we can get up too.',
			'Simon helps Jesus carry the cross. We help Jesus when we help someone who is tired or sad.',
			'Brave Veronica wipes the face of Jesus with her veil, and He leaves the image of His holy face on it.',
			'Jesus meets His Mother on the way, and her loving heart is full of sorrow.'
		],
		[
			'Jesus stretches His arms wide on the Cross to show how much He loves every child in the whole world.',
			'Jesus forgives the people who hurt Him. We can forgive others too.',
			'From the Cross, Jesus gives us His own Mother, Mary, to be our Mother too.',
			'Jesus promises the good thief, “This day thou shalt be with me in paradise.”',
			'Jesus dies on the Cross to open the gates of Heaven for us. Let’s thank Him for His great love.'
		]
	],
	glorious: [
		[
			'Alleluia! Jesus rises alive from the tomb, shining brighter than the morning sun!',
			'The holy women come to the tomb early in the morning, and an angel tells them, “He is risen!”',
			'Mary Magdalen is crying in the garden, until Jesus calls her by her name. Jesus knows our names too.',
			'Jesus shows Thomas His wounds, and Thomas says, “My Lord, and my God.” We can whisper this when the priest lifts up the Host.',
			'Because Jesus rose from the dead, death is not the end. One day we can live with Him forever.'
		],
		[
			'Jesus lifts His hands to bless His friends and rises into the sky to make a home for us in Heaven.',
			'A cloud hides Jesus as He goes up, and two angels say that He will come back one day.',
			'Jesus says, “I am with you all days.” Even when we cannot see Him, He is always with us.',
			'Jesus goes to Heaven to get a place ready for us. Heaven is our true home.',
			'Before Jesus goes up, He tells His friends to share the Good News with the whole world.'
		],
		[
			'The Holy Ghost comes down like gentle flames of fire to fill Mary and the Apostles with joy and courage!',
			'Mary and the Apostles pray together for nine days, waiting for the Holy Ghost.',
			'A sound like a mighty wind fills the house, and tongues like fire rest on each of the Apostles.',
			'The Apostles were afraid, but now they go out bravely to tell everyone about Jesus.',
			'We received the Holy Ghost when we were baptized. We can ask Him to help us be good and brave.'
		],
		[
			'Angels carry Our Lady, body and soul, up into Heaven to be with her Son Jesus forever!',
			'Jesus loves His Mother so much that He takes her to Heaven, body and soul.',
			'Mary is with Jesus in Heaven, and she prays for each one of us every day.',
			'Mary was always full of grace, so God did not let her body stay in the grave.',
			'One day we hope to see Our Lady in Heaven. Let’s ask her to help us get there.'
		],
		[
			'In Heaven, Jesus and God the Father crown Our Lady as Queen of Heaven and Earth!',
			'Our Lady is a queen and a mother, and a good mother always listens to her children.',
			'All the angels and saints in Heaven honor Mary as their Queen.',
			'Mary’s crown is God’s reward for loving Him faithfully all her life. If we stay faithful, He has a crown for us too.',
			'Every Hail Mary we pray is like a rose we give to our Queen.'
		]
	]
};

/**
 * Which of `count` lines a mystery shows on a date. Each set is prayed on two weekdays (Monday and Thursday, Tuesday
 * and Friday, Wednesday and Saturday) and on some Sundays, so counting those weekdays, rather than days, steps through
 * every line in turn; a Sunday takes one from the other half of the list. `offset` keeps the five mysteries apart.
 */
export function turnFor(date: string, count: number, offset = 0): number {
	const day = Math.round(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
	const weekday = (((day + 4) % 7) + 7) % 7;
	const week = Math.floor((day + 3) / 7);
	const turn = weekday === 0 ? 2 * week + 1 + Math.floor(count / 2) : 2 * week + (weekday >= 4 ? 1 : 0);
	return (((turn + offset) % count) + count) % count;
}

/** Every meditation of one mystery, in the bank's order. */
export function meditationsOf(set: RosarySetId, mystery: number): Meditation[] {
	return MEDITATIONS[set][mystery].map((entry) => (typeof entry === 'number' ? { text: POINTS[set][mystery][entry - 1] } : entry));
}

export function meditationFor(set: RosarySetId, mystery: number, date: string): Meditation {
	const all = meditationsOf(set, mystery);
	return all[turnFor(date, all.length, mystery)];
}

/** A meditation as one line of plain text, its reference in brackets, for screens that show text only. */
export function meditationText(meditation: Meditation): string {
	return meditation.ref ? `${meditation.text} (${meditation.ref})` : meditation.text;
}

export function childLineFor(set: RosarySetId, mystery: number, date: string): string {
	const lines = CHILDREN_LINES[set][mystery];
	return lines[turnFor(date, lines.length, mystery)];
}
