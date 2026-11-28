import { adventSunday } from './calendar1962.js';

/** The content of one Jesse Tree day, independent of the year. */
export interface JesseStory {
	title: string;
	symbol: string;
	scripture: string;
	reference: string;
	story: string;
	lookFor: string;
	prayer: string;
	art: string;
	artCredit: string;
	/** The O Antiphon of the day (Dec 17–23). */
	antiphon?: { title: string; text: string };
	/** The matching woodcut in The Bible in Pictures (plate number). */
	plate?: number;
	/** The matching chapter of "Stories From God’s Holy Book" in Storybook. */
	chapter?: number;
}

/** One Jesse Tree day in a given year. */
export interface JesseEntry extends JesseStory {
	/** Month-day, e.g. "12-01". */
	md: string;
	/** The full date, e.g. "2027-12-01". */
	iso: string;
	/** Display label, e.g. "Day 1 · Dec 1" or "First Sunday of Advent · Nov 28". */
	badge: string;
	/** Short chip label for the tree rail. */
	shortLabel: string;
}

/** Advent begins: shown on the First Sunday of Advent when it falls in November. */
const ADVENT_BEGINS: JesseStory = {
		title: "The First Purple Candle",
		symbol: "Advent Wreath",
		scripture: "Watch ye therefore, for you know not at what hour your Lord will come.",
		reference: "St. Matthew 24:42",
		story: "Today Advent begins! We light the very first purple candle on the wreath and start watching for Baby Jesus. Every day from now until Christmas, we will hang a new story on our Jesse Tree to remember how God prepared the world for His Son.",
		lookFor: "The silver tree growing up from Jesse asleep in his red hat, with Mary and Baby Jesus at the very top.",
		prayer: "Come, Lord Jesus! Make our home ready for You.",
		art: "jesse-tree.jpg",
		artCredit: "Master of James IV of Scotland · The Tree of Jesse, Spinola Hours (c. 1510–1520)"
};

/** St. Andrew (Nov 30): shown when Advent has already begun by then. */
const ST_ANDREW: JesseStory = {
		title: "St. Andrew Follows Jesus",
		symbol: "Fisherman’s Net",
		scripture: "Come ye after Me, and I will make you to be fishers of men.",
		reference: "St. Matthew 4:19",
		story: "St. Andrew was a brave fisherman who dropped his nets right away to follow Jesus and ran to bring his brother Peter to meet Him too. On his feast day, we ask God for eager hearts ready to welcome Christ this Advent.",
		lookFor: "St. Andrew’s gentle face and the crossed wood he loved so much.",
		prayer: "St. Andrew, help us run to Jesus with joyful hearts.",
		art: "saint-andrew.jpg",
		artCredit: "St. Andrew · Classical Sacred Masterpiece"
};

/** Days 1–25: December 1 to Christmas Day. */
const DAYS: (JesseStory & { md: string })[] = [
	{
		md: '12-01',
		title: "Creation — God Makes the World",
		symbol: "Sun, Moon & Earth",
		scripture: "In the beginning God created heaven, and earth.",
		reference: "Genesis 1:1",
		story: "Before there were bunnies, trees, oceans, or stars, there was only God. God spoke with love and made the bright sun, the glowing moon, the green grass, and every animal—and He saw that it was very good!",
		lookFor: "The glowing sun and moon springing into the sky at God’s command.",
		prayer: "Thank You, God, for making the sun, the stars, and our whole world.",
		art: "jesse-creation.jpg",
		artCredit: "Michelangelo · Creation of the Sun and Moon (Sistine Chapel)",
		plate: 1,
		chapter: 1
	},
	{
		md: '12-02',
		title: "Adam & Eve in the Garden",
		symbol: "Apple & Blossom",
		scripture: "And the Lord God had planted a paradise of pleasure from the beginning.",
		reference: "Genesis 2:8",
		story: "God made a beautiful garden full of gentle animals and sweet fruit for Adam and Eve. When they disobeyed God and had to leave the garden, God made a loving promise right away: one day He would send a Saviour to bring us home.",
		lookFor: "How many peaceful animals can you spot resting in the garden?",
		prayer: "Good Father, help us listen to You and obey with cheerful hearts.",
		art: "jesse-eden.jpg",
		artCredit: "Jan Brueghel the Elder & Rubens · The Garden of Eden",
		plate: 10,
		chapter: 3
	},
	{
		md: '12-03',
		title: "Noah’s Ark & the Rainbow",
		symbol: "Ark & Rainbow",
		scripture: "I will set My bow in the clouds, and it shall be the sign of a covenant.",
		reference: "Genesis 9:13",
		story: "God asked good Noah to build a giant wooden boat so his family and pairs of every animal would stay safe during the great rain. When the sun came back out, God painted a bright rainbow across the sky as His promise of love.",
		lookFor: "All the animals walking two by two up the wooden ramp into the ark!",
		prayer: "Thank You, Lord, for keeping our family safe under Your care.",
		art: "jesse-noah.jpg",
		artCredit: "Edward Hicks · Noah’s Ark (1846)",
		plate: 16,
		chapter: 4
	},
	{
		md: '12-04',
		title: "Abraham Counts the Stars",
		symbol: "Starry Sky",
		scripture: "Look up to heaven and number the stars, if thou canst.",
		reference: "Genesis 15:5",
		story: "God led Abraham outside at night and told him to look up at the twinkling sky. God promised that Abraham’s family would grow as big as all the stars—and through his family, Jesus would one day bless the whole world.",
		lookFor: "Abraham gazing upward in wonder at God’s great promise.",
		prayer: "Lord, teach us to trust Your promises just like Father Abraham.",
		art: "jesse-abraham.jpg",
		artCredit: "James Tissot · God’s Promise to Abraham",
		plate: 22,
		chapter: 6
	},
	{
		md: '12-05',
		title: "God Provides the Ram for Isaac",
		symbol: "Ram in the Thicket",
		scripture: "God will provide Himself a victim for an holocaust, my son.",
		reference: "Genesis 22:8",
		story: "Abraham loved God so much that he trusted Him completely, even on a steep mountain climb with his son Isaac. At the right moment, an angel called from heaven and showed them a ram caught in the bushes—pointing ahead to Jesus, the Lamb of God.",
		lookFor: "The bright angel reaching out to stop Abraham’s hand.",
		prayer: "Jesus, Lamb of God, thank You for loving us so much.",
		art: "jesse-isaac.jpg",
		artCredit: "Rembrandt · The Angel Stopping Abraham, detail (1635)",
		plate: 28,
		chapter: 6
	},
	{
		md: '12-06',
		title: "Jacob’s Ladder of Angels",
		symbol: "Golden Ladder",
		scripture: "And he saw in his sleep a ladder standing upon the earth, and the top thereof touching heaven.",
		reference: "Genesis 28:12",
		story: "One night Jacob rested his head on a stone and dreamed of a shining ladder reaching all the way up to heaven, with angels walking up and down! Today is also St. Nicholas Day—God sends His angels and saints to watch over us.",
		lookFor: "The golden light and angels shining over Jacob while he sleeps.",
		prayer: "Guardian Angel, watch over us tonight while we sleep.",
		art: "jesse-jacob-ladder.jpg",
		artCredit: "Bartolomé Esteban Murillo · Jacob’s Dream (1665)",
		plate: 32
	},
	{
		md: '12-07',
		title: "Joseph’s Coat of Many Colours",
		symbol: "Colourful Coat",
		scripture: "Now Israel loved Joseph above all his sons, and he made him a coat of divers colours.",
		reference: "Genesis 37:3",
		story: "Joseph’s father gave him a special bright coat. Even when his brothers were unkind and sent him far away to Egypt, God stayed close to Joseph and turned his hard days into a way to feed and forgive his whole family.",
		lookFor: "Young Joseph surrounded by his brothers under the desert sky.",
		prayer: "Lord, give us kind and forgiving hearts like Joseph.",
		art: "jesse-joseph-coat.jpg",
		artCredit: "James Tissot · Joseph and His Brothers",
		plate: 38,
		chapter: 5
	},
	{
		md: '12-08',
		title: "Mary, the Promised Mother",
		symbol: "Lily & Crescent Moon",
		scripture: "I will put enmities between thee and the woman, and thy seed and her seed: she shall crush thy head.",
		reference: "Genesis 3:15",
		story: "Right after Adam and Eve disobeyed in the Garden, God made a wonderful promise: one day a Woman would come whose Son would crush the wicked serpent. That Woman is Mary! On the Feast of the Immaculate Conception we celebrate that God kept her pure and full of grace from the very first moment of her life.",
		lookFor: "Can you find the crescent moon under Mary’s feet and the little angels all around her?",
		prayer: "O Mary, conceived without sin, pray for us who have recourse to thee!",
		art: "saint-immaculate.jpg",
		artCredit: "Murillo · The Immaculate Conception",
		plate: 8,
		chapter: 3
	},
	{
		md: '12-09',
		title: "Moses & the Burning Bush",
		symbol: "Flame & Sandals",
		scripture: "Put off the shoes from thy feet: for the place whereon thou standest is holy ground.",
		reference: "Exodus 3:5",
		story: "When Moses stepped closer to the glowing bush, God asked him to take off his sandals because he was standing on holy ground. God chose Moses to lead His people out of sadness into freedom.",
		lookFor: "The little orange flames in the green tree, and Moses with one shoe off.",
		prayer: "Lord, help us be quiet and reverent whenever we come into Your church.",
		art: "jesse-burning-bush.jpg",
		artCredit: "Master of the Triumphs of Petrarch · Moses and the Burning Bush (c. 1503)",
		plate: 47,
		chapter: 7
	},
	{
		md: '12-10',
		title: "The Passover Lamb",
		symbol: "Little White Lamb",
		scripture: "And it shall be a lamb without blemish.",
		reference: "Exodus 12:5",
		story: "On the night God rescued His people from Egypt, every family gathered indoors and shared a quiet meal around a gentle lamb. Long afterward, Jesus became the true Lamb of God who saves us forever.",
		lookFor: "The family preparing their doorway in the warm candlelight.",
		prayer: "Thank You, Jesus, for watching over our home and family.",
		art: "jesse-passover.jpg",
		artCredit: "James Tissot · The Signs on the Door (Passover)",
		plate: 49,
		chapter: 8
	},
	{
		md: '12-11',
		title: "The Ten Commandments",
		symbol: "Two Stone Tablets",
		scripture: "Honour thy father and thy mother.",
		reference: "Exodus 20:12",
		story: "High on Mount Sinai, God gave Moses two stone tablets with ten wise rules to help people love God and be kind to one another—including loving and listening to Mama and Papa!",
		lookFor: "Moses holding the stone tablets written with God’s loving laws.",
		prayer: "Lord, help us love You first and love our family well.",
		art: "jesse-ten-commandments.jpg",
		artCredit: "Philippe de Champaigne · Moses with the Ten Commandments (1648)",
		plate: 54,
		chapter: 8
	},
	{
		md: '12-12',
		title: "Ruth Gathers Golden Grain",
		symbol: "Sheaf of Wheat",
		scripture: "Whithersoever thou shalt go, I will go: thy people shall be my people, and thy God my God.",
		reference: "Ruth 1:16",
		story: "Sweet Ruth worked hard in the sunny golden wheat fields to take care of her mother-in-law Naomi. God blessed Ruth’s faithful love so much that she became the great-grandmother of King David—and part of Jesus’ own family!",
		lookFor: "The bundle of golden wheat Ruth carries in her arms.",
		prayer: "God, make us helpful and loyal to everyone in our family.",
		art: "jesse-ruth.jpg",
		artCredit: "Alexandre Cabanel · Ruth Gleaning in the Field",
		plate: 85
	},
	{
		md: '12-13',
		title: "St. Lucy & the Light of Jesse’s Tree",
		symbol: "Sprouting Branch",
		scripture: "And there shall come forth a rod out of the root of Jesse, and a flower shall rise up out of his root.",
		reference: "Isaiah 11:1",
		story: "Even in cold winter, when a tree stump looks bare, God can make a fresh green branch and a bright flower grow right out of it! Today is also St. Lucy’s Day—she carried bright candles in the dark to bring food to the poor.",
		lookFor: "The gentle light St. Lucy carries to brighten the winter.",
		prayer: "St. Lucy, help us bring Jesus’ warm light to others.",
		art: "saint-lucy.jpg",
		artCredit: "St. Lucy · Classical Sacred Art"
	},
	{
		md: '12-14',
		title: "David the Shepherd & His Harp",
		symbol: "Golden Harp",
		scripture: "The Lord ruleth me: and I shall want nothing.",
		reference: "Psalm 22:1",
		story: "Before David became a great king, he was a little shepherd boy watching his sheep on the green hills of Bethlehem and playing sweet songs to God on his harp. Jesus would be born in David’s very same town!",
		lookFor: "King David’s hands gently plucking the golden strings of his harp.",
		prayer: "Lord, You are our Good Shepherd; thank You for singing joy into our hearts.",
		art: "jesse-david-harp.jpg",
		artCredit: "Gerard van Honthorst · King David Playing the Harp (1622)",
		plate: 134,
		chapter: 9
	},
	{
		md: '12-15',
		title: "King Solomon’s Golden Temple",
		symbol: "Golden Temple",
		scripture: "Give therefore to Thy servant an understanding heart.",
		reference: "3 Kings 3:9",
		story: "When God asked young King Solomon what gift he wanted most, Solomon didn’t ask for toys or gold—he asked for a wise, good heart! Then he built a gleaming stone and gold house where people could come and pray to God.",
		lookFor: "King Solomon kneeling to pray, and the white dove in the dark blue cloud.",
		prayer: "God, give us wise and gentle hearts that know what is right.",
		art: "jesse-solomon.jpg",
		artCredit: "Willem Vrelant · Solomon Praying, Arenberg Hours (early 1460s)",
		plate: 110
	},
	{
		md: '12-16',
		title: "Elijah Hears God’s Gentle Whisper",
		symbol: "Chariot & Soft Breeze",
		scripture: "And after the fire a whistling of a gentle air.",
		reference: "3 Kings 19:12",
		story: "The prophet Elijah waited on a mountain to hear God. First came a mighty wind, then an earthquake, then a bright fire—but God wasn’t in the loud noises. God came in a tiny, soft whisper!",
		lookFor: "The prophet Elijah listening closely beneath the quiet sky.",
		prayer: "Lord, help us be still and listen for Your gentle voice.",
		art: "jesse-elijah.jpg",
		artCredit: "Gustave Doré · The Prophet Elijah",
		plate: 117
	},
	{
		md: '12-17',
		title: "Isaiah Promises Emmanuel",
		symbol: "Scroll of Prophecy",
		scripture: "Behold a virgin shall conceive, and bear a son, and his name shall be called Emmanuel.",
		reference: "Isaiah 7:14",
		story: "Today the special O Antiphons begin! Long before Christmas, the prophet Isaiah wrote on his scroll that a little Child would be born named Emmanuel—which means “God is with us.”",
		lookFor: "Isaiah holding his book while an angel whispers beside his shoulder.",
		prayer: "O Wisdom from on high, come and teach us Your ways!",
		art: "jesse-isaiah.jpg",
		artCredit: "Michelangelo · The Prophet Isaiah (Sistine Chapel)",
		antiphon: { title: "O Sapientia", text: "O Wisdom, who camest out of the mouth of the Most High, reaching from end to end and ordering all things mightily and sweetly: come and teach us the way of prudence." },
		plate: 139
	},
	{
		md: '12-18',
		title: "Jonah & the Great Fish",
		symbol: "Whale & Waves",
		scripture: "Now the Lord prepared a great fish to swallow up Jonas.",
		reference: "Jonas 2:1",
		story: "When Jonah tried to sail away instead of obeying God, a huge storm rolled in and a giant fish swallowed him right up! Inside the whale’s belly Jonah prayed, and God brought him safely back to the sandy shore.",
		lookFor: "The giant splashing waves and the great fish by the shore.",
		prayer: "Thank You, God, for always hearing us whenever we call to You.",
		art: "jesse-jonah.jpg",
		artCredit: "Jonah and the Great Fish · Classical Sacred Art",
		antiphon: { title: "O Adonai", text: "O Adonai, and Leader of the house of Israel, who didst appear to Moses in the flame of the burning bush, and didst give him the law on Sinai: come and redeem us with an outstretched arm." },
		chapter: 10
	},
	{
		md: '12-19',
		title: "The Root of Jesse",
		symbol: "Jesse Tree Blossom",
		scripture: "In that day the root of Jesse, who standeth for an ensign of the people, him the Gentiles shall beseech.",
		reference: "Isaiah 11:10",
		story: "We are almost at Christmas! Just like a family tree connects grandparents, parents, and children, the Jesse Tree connects all of God’s faithful friends right up to Mary, Joseph, and Baby Jesus.",
		lookFor: "The kings sitting in the silver branches, climbing up toward Mary and Baby Jesus.",
		prayer: "O Flower of Jesse’s stem, bloom with joy in our home!",
		art: "jesse-tree.jpg",
		artCredit: "Master of James IV of Scotland · The Tree of Jesse, Spinola Hours (c. 1510–1520)",
		antiphon: { title: "O Radix Jesse", text: "O Root of Jesse, who standest for an ensign of the people, before whom kings shall keep silence and unto whom the Gentiles shall make their supplication: come to deliver us, and tarry not." }
	},
	{
		md: '12-20',
		title: "Daniel & the Sleepy Lions",
		symbol: "Gentle Lions",
		scripture: "My God hath sent His angel, and hath shut up the mouths of the lions.",
		reference: "Daniel 6:22",
		story: "Daniel prayed to God three times every single day—even when a king tried to stop him and put him in a den of big roaring lions! God sent His angel to keep every lion calm and quiet all night long.",
		lookFor: "All the big lions pacing quietly while brave Daniel stands calm.",
		prayer: "Thank You, God, for making us brave and never leaving us alone.",
		art: "jesse-daniel.jpg",
		artCredit: "Briton Rivière · Daniel’s Answer to the King (1890)",
		antiphon: { title: "O Clavis David", text: "O Key of David, and Sceptre of the house of Israel, who openest and no man shutteth, who shuttest and no man openeth: come, and bring forth from his prison-house the captive that sitteth in darkness." },
		plate: 160,
		chapter: 11
	},
	{
		md: '12-21',
		title: "St. John the Baptist Points the Way",
		symbol: "Little Lamb & Shell",
		scripture: "Prepare ye the way of the Lord, make straight His paths.",
		reference: "St. Matthew 3:3",
		story: "Jesus’ cousin John lived out in the wild desert, wearing camel’s hair and telling everyone the happiest news: “Get ready! Jesus is coming very soon!” Look how gently young John holds his little lamb.",
		lookFor: "The little fuzzy lamb resting right beside young St. John.",
		prayer: "St. John the Baptist, help us make our hearts ready for Jesus.",
		art: "jesse-john-baptist.jpg",
		artCredit: "Bartolomé Esteban Murillo · St. John the Baptist as a Child",
		antiphon: { title: "O Oriens", text: "O Dayspring, Brightness of the everlasting light, and Sun of justice: come and enlighten them that sit in darkness and in the shadow of death." },
		plate: 174
	},
	{
		md: '12-22',
		title: "St. Joseph the Faithful Carpenter",
		symbol: "Carpenter’s Square & Lily",
		scripture: "Joseph, son of David, fear not to take unto thee Mary thy wife.",
		reference: "St. Matthew 1:20",
		story: "St. Joseph was a strong, quiet carpenter who worked with wood and tools. When an angel spoke to him in a dream, Joseph took loving care of Mary and became the best earthly father for Baby Jesus.",
		lookFor: "St. Joseph’s gentle arms protecting little Jesus.",
		prayer: "Good St. Joseph, watch over our Papa and our whole home.",
		art: "saint-joseph.jpg",
		artCredit: "St. Joseph and the Christ Child · Classical Sacred Art",
		antiphon: { title: "O Rex Gentium", text: "O King of the Gentiles and their Desired One, the Cornerstone that makest both one: come and save man, whom Thou formedst out of the slime of the earth." },
		plate: 170
	},
	{
		md: '12-23',
		title: "Mary Says Yes to the Angel",
		symbol: "White Lily",
		scripture: "Behold the handmaid of the Lord; be it done to me according to thy word.",
		reference: "St. Luke 1:38",
		story: "The Archangel Gabriel flew down from heaven to a quiet house in Nazareth and greeted Mary: “Hail, full of grace!” Mary smiled and said a whole-hearted “Yes!” to becoming the Mother of Jesus.",
		lookFor: "The angel’s glowing wings and the pure white lily beside Mary.",
		prayer: "Hail Mary, full of grace, teach us to say “yes” to God like you.",
		art: "joyful-1-annunciation.jpg",
		artCredit: "The Annunciation · Classical Sacred Masterpiece",
		antiphon: { title: "O Emmanuel", text: "O Emmanuel, our King and Lawgiver, the Expected of the nations and their Saviour: come to save us, O Lord our God." },
		plate: 162,
		chapter: 12
	},
	{
		md: '12-24',
		title: "The Journey to Bethlehem",
		symbol: "Shining Star",
		scripture: "And thou, Bethlehem Ephrata, art a little one among the thousands of Juda.",
		reference: "Micheas 5:2",
		story: "Tonight is Christmas Eve! Mary and Joseph have arrived in little Bethlehem beneath a quiet starry sky. All the candles are lit, the shepherds are watching their sheep on the hills, and tonight Baby Jesus will be born!",
		lookFor: "The warm golden light glowing on the shepherds’ happy faces.",
		prayer: "Come, Baby Jesus! Tonight our hearts are Your cozy manger.",
		art: "jesse-bethlehem.jpg",
		artCredit: "Gerard van Honthorst · Adoration of the Shepherds (1622)",
		plate: 165,
		chapter: 12
	},
	{
		md: '12-25',
		title: "The Nativity — Jesus Is Born!",
		symbol: "Baby Jesus in the Manger",
		scripture: "For this day is born to you a Saviour, who is Christ the Lord, in the city of David.",
		reference: "St. Luke 2:11",
		story: "Merry Christmas! Every single story on our Jesse Tree has come true tonight! Baby Jesus lies wrapped in warm swaddling clothes in the manger while Mary, Joseph, the shepherds, and the angels sing “Glory to God in the highest!”",
		lookFor: "Sweet Baby Jesus shining softly in the straw while Mary and Joseph adore Him.",
		prayer: "Happy Birthday, Baby Jesus! We love You with all our hearts!",
		art: "joyful-3-nativity.jpg",
		artCredit: "The Nativity · Classical Sacred Masterpiece",
		plate: 166,
		chapter: 12
	}
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function label(md: string): string {
	const [m, d] = md.split('-').map(Number);
	return `${MONTHS[m - 1]} ${d}`;
}

/**
 * The Jesse Tree of one year: the First Sunday of Advent (computed: the fourth Sunday before
 * Christmas, Nov 27 – Dec 3), St. Andrew when Advent has begun by Nov 30, then Days 1–25.
 */
export function jesseEntries(year: number): JesseEntry[] {
	const advent = adventSunday(year);
	const adventMd = advent.slice(5);
	const list: JesseEntry[] = [];
	if (adventMd < '12-01') {
		list.push({ ...ADVENT_BEGINS, md: adventMd, iso: advent, badge: `First Sunday of Advent · ${label(adventMd)}`, shortLabel: label(adventMd) });
		if (adventMd < '11-30') list.push({ ...ST_ANDREW, md: '11-30', iso: `${year}-11-30`, badge: 'St. Andrew · Nov 30', shortLabel: 'Nov 30' });
	}
	DAYS.forEach((d, i) => {
		const n = i + 1;
		const when = d.md === adventMd ? 'First Sunday of Advent' : d.md === '12-24' ? 'Christmas Eve' : d.md === '12-25' ? 'Christmas Day' : label(d.md);
		list.push({ ...d, iso: `${year}-${d.md}`, badge: `Day ${n} · ${when}`, shortLabel: String(n) });
	});
	return list;
}

export interface JesseView {
	year: number;
	entries: JesseEntry[];
	/** Index currently being displayed */
	activeIndex: number;
	/** Index of today's entry (-1 before Advent, the last index from Dec 26 to Jan 6) */
	todayIndex: number;
	/** True from Nov 20 to Jan 6, so the Today page shows the Jesse Tree card */
	showOnToday: boolean;
	/** True when today itself is on the Jesse Tree */
	inSeason: boolean;
	/** Days until Advent begins (0 once it has) */
	daysUntilStart: number;
	/** The entry for the Today page's card */
	todayEntry: JesseEntry;
}

const DAY_MS = 86_400_000;

function daysBetween(from: string, to: string): number {
	return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / DAY_MS);
}

export function getJesseView(isoDate: string, requestedMd?: string | null): JesseView {
	const [y, m, d] = isoDate.split('-').map(Number);
	// Jan 1–6 still belong to last year's tree; from Jan 7 the coming Advent's tree is previewed.
	const year = m === 1 && d <= 6 ? y - 1 : y;
	const entries = jesseEntries(year);
	const first = entries[0].iso;
	const last = entries[entries.length - 1].iso;

	let todayIndex = -1;
	let inSeason = false;
	let daysUntilStart = 0;
	const exact = entries.findIndex((e) => e.iso === isoDate);
	if (exact >= 0) {
		todayIndex = exact;
		inSeason = true;
	} else if (isoDate > last) {
		todayIndex = entries.length - 1;
	} else {
		daysUntilStart = daysBetween(isoDate, first);
	}

	let activeIndex = todayIndex >= 0 ? todayIndex : entries.findIndex((e) => e.md === '12-01');
	if (requestedMd) {
		const reqIdx = entries.findIndex((e) => e.md === requestedMd);
		if (reqIdx >= 0) activeIndex = reqIdx;
	}

	return {
		year,
		entries,
		activeIndex,
		todayIndex,
		showOnToday: (m === 11 && d >= 20) || m === 12 || (m === 1 && d <= 6),
		inSeason,
		daysUntilStart,
		todayEntry: entries[todayIndex >= 0 ? todayIndex : 0]
	};
}
