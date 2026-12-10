/**
 * The Jesse Tree: one day for each of December 1 to 25, from Creation to the Nativity. Brought over from the first Oremus
 * (family-apps apps/oremus/src/lib/core/jesseTree.ts), with every painting looked at again and the wrong ones replaced.
 *
 * `verse` is Holy Scripture in the Douay-Rheims (Challoner) and `scripture` its reference. `story` and `lookFor` are our
 * own plain family notes (the story told to the children, and what to find in the painting): never the Church's text
 * and never a prayer. The first Oremus's made-up day prayers are left out on purpose.
 *
 * Each painting is a public-domain work in media/jesse-tree/, and `w`/`h` are its size in pixels (the tests check them),
 * so a screen can hold its space before it loads. Those taken from Wikimedia Commons are named in the comment above
 * their day.
 */
import * as v from 'valibot';

export const JesseDay = v.object({
	/** 1 is December 1, 25 is Christmas Day. */
	day: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(25)),
	title: v.pipe(v.string(), v.nonEmpty()),
	/** The ornament hung on the tree. */
	symbol: v.pipe(v.string(), v.nonEmpty()),
	/** Where the verse is found, by the Douay-Rheims's names ("3 Kings 3:9", "Micheas 5:2"). */
	scripture: v.pipe(v.string(), v.regex(/^(St\. )?[1-4]? ?[A-Z][a-z]+ \d+:\d+$/)),
	/** The verse in the Douay-Rheims (Challoner), word for word. */
	verse: v.pipe(v.string(), v.nonEmpty()),
	/** Our own short children's story for the day. */
	story: v.pipe(v.string(), v.nonEmpty()),
	/** Our own note of what to find in the painting. */
	lookFor: v.pipe(v.string(), v.nonEmpty()),
	/** The painting's file in media/jesse-tree/. */
	art: v.pipe(v.string(), v.regex(/^\d\d-[a-z-]+\.jpg$/)),
	w: v.pipe(v.number(), v.integer(), v.minValue(1)),
	h: v.pipe(v.number(), v.integer(), v.minValue(1)),
	/** "Artist · Title (where it is kept)". */
	artCredit: v.pipe(v.string(), v.nonEmpty())
});
export type JesseDay = v.InferOutput<typeof JesseDay>;

export const JesseTree = v.pipe(
	v.array(JesseDay),
	v.length(25),
	v.check((days) => days.every((d, i) => d.day === i + 1), 'the days run 1 to 25 in order')
);

export const JESSE_TREE: JesseDay[] = v.parse(JesseTree, [
	{
		day: 1,
		title: 'Creation — God Makes the World',
		symbol: 'Sun, Moon & Earth',
		scripture: 'Genesis 1:1',
		verse: 'In the beginning God created heaven, and earth.',
		story: 'Before there were bunnies, trees, oceans, or stars, there was only God. God spoke with love and made the bright sun, the glowing moon, the green grass, and every animal—and He saw that it was very good!',
		lookFor: 'The glowing sun and the pale moon springing into the sky at God’s command.',
		// commons.wikimedia.org/wiki/File:Michelangelo_-_Creation_of_Sun_Moon_and_Planets_post_restoration_crop.jpg
		art: '01-creation.jpg',
		w: 1600,
		h: 737,
		artCredit: 'Michelangelo · The Creation of the Sun, Moon and Plants (Sistine Chapel)'
	},
	{
		day: 2,
		title: 'Adam & Eve in the Garden',
		symbol: 'Apple & Blossom',
		scripture: 'Genesis 2:8',
		verse: 'And the Lord God had planted a paradise of pleasure from the beginning: wherein he placed man whom he had formed.',
		story: 'God made a beautiful garden full of gentle animals and sweet fruit for Adam and Eve. When they disobeyed God and had to leave the garden, God made a loving promise right away: one day He would send a Saviour to bring us home.',
		lookFor: 'How many peaceful animals can you spot? Look far away in the sunny meadow to find Adam and Eve.',
		// commons.wikimedia.org/wiki/File:Jan_Brueghel_(I)_-_Earth_(The_Earthly_Paradise)_-_WGA3552.jpg
		art: '02-eden.jpg',
		w: 1400,
		h: 948,
		artCredit: 'Jan Brueghel the Elder · The Earthly Paradise (Louvre)'
	},
	{
		day: 3,
		title: 'Noah’s Ark & the Rainbow',
		symbol: 'Ark & Rainbow',
		scripture: 'Genesis 9:13',
		verse: 'I will set my bow in the clouds, and it shall be the sign of a covenant between me, and between the earth.',
		story: 'God asked good Noah to build a giant wooden boat so his family and pairs of every animal would stay safe during the great rain. When the sun came back out, God painted a bright rainbow across the sky as His promise of love.',
		lookFor: 'All the animals walking two by two up the wooden ramp into the ark!',
		art: '03-noah.jpg',
		w: 1200,
		h: 1047,
		artCredit: 'Edward Hicks · Noah’s Ark, 1846 (Philadelphia Museum of Art)'
	},
	{
		day: 4,
		title: 'Abraham Counts the Stars',
		symbol: 'Starry Sky',
		scripture: 'Genesis 15:5',
		verse: 'And he brought him forth abroad, and said to him: Look up to heaven and number the stars, if thou canst. And he said to him: So shall thy seed be.',
		story: 'God led Abraham outside at night and told him to look up at the twinkling sky. God promised that Abraham’s family would grow as big as all the stars—and through his family, Jesus would one day bless the whole world.',
		lookFor: 'God pointing up at the starry night sky while Abraham kneels at the door of his tent.',
		// commons.wikimedia.org/wiki/File:Schnorr_von_Carolsfeld_Bibel_in_Bildern_1860_024.png
		art: '04-abraham.jpg',
		w: 1124,
		h: 911,
		artCredit: 'Julius Schnorr von Carolsfeld · God’s Promise to Abraham (The Bible in Pictures, 1860)'
	},
	{
		day: 5,
		title: 'God Provides the Ram for Isaac',
		symbol: 'Ram in the Thicket',
		scripture: 'Genesis 22:8',
		verse: 'And Abraham said: God will provide himself a victim for an holocaust, my son.',
		story: 'Abraham loved God so much that he trusted Him completely, even on a steep mountain climb with his son Isaac. At the right moment, an angel called from heaven and showed them a ram caught in the bushes—pointing ahead to Jesus, the Lamb of God.',
		lookFor: 'The bright angel catching Abraham’s hand, and the knife falling away.',
		// commons.wikimedia.org/wiki/File:Rembrandt_Abraham%27s_Sacrifice_(Hermitage).jpg
		art: '05-isaac.jpg',
		w: 1088,
		h: 1600,
		artCredit: 'Rembrandt · The Sacrifice of Isaac, 1635 (Hermitage)'
	},
	{
		day: 6,
		title: 'Jacob’s Ladder of Angels',
		symbol: 'Golden Ladder',
		scripture: 'Genesis 28:12',
		verse: 'And he saw in his sleep a ladder standing upon the earth, and the top thereof touching heaven: the angels also of God ascending and descending by it.',
		story: 'One night Jacob rested his head on a stone and dreamed of a shining ladder reaching all the way up to heaven, with angels walking up and down! Today is also St. Nicholas Day—God sends His angels and saints to watch over us.',
		lookFor: 'The golden light and the angels climbing the ladder while Jacob sleeps.',
		art: '06-jacob.jpg',
		w: 1280,
		h: 861,
		artCredit: 'Bartolomé Esteban Murillo · Jacob’s Dream (Hermitage)'
	},
	{
		day: 7,
		title: 'Joseph’s Coat of Many Colours',
		symbol: 'Colourful Coat',
		scripture: 'Genesis 37:3',
		verse: 'Now Israel loved Joseph above all his sons, because he had him in his old age: and he made him a coat of divers colours.',
		story: 'Joseph’s father gave him a special bright coat. Even when his brothers were unkind and sent him far away to Egypt, God stayed close to Joseph and turned his hard days into a way to feed and forgive his whole family.',
		lookFor: 'The brothers holding up Joseph’s bright patterned coat for their father Jacob.',
		// commons.wikimedia.org/wiki/File:Ford_Madox_Brown_-_The_Coat_of_Many_Colours_-_Google_Art_Project.jpg
		art: '07-joseph-coat.jpg',
		w: 1549,
		h: 1600,
		artCredit: 'Ford Madox Brown · The Coat of Many Colours (Walker Art Gallery, Liverpool)'
	},
	{
		day: 8,
		title: 'Mary, the Promised Mother',
		symbol: 'Lily & Crescent Moon',
		scripture: 'Genesis 3:15',
		verse: 'I will put enmities between thee and the woman, and thy seed and her seed: she shall crush thy head, and thou shalt lie in wait for her heel.',
		story: 'Right after Adam and Eve disobeyed in the Garden, God made a wonderful promise: one day a Woman would come whose Son would crush the wicked serpent. That Woman is Mary! On the Feast of the Immaculate Conception we celebrate that God kept her pure and full of grace from the very first moment of her life.',
		lookFor: 'Can you find the crescent moon under Mary’s feet and the little angels all around her?',
		art: '08-immaculate.jpg',
		w: 1091,
		h: 1600,
		artCredit: 'Bartolomé Esteban Murillo · The Immaculate Conception of Los Venerables (Prado)'
	},
	{
		day: 9,
		title: 'Moses & the Burning Bush',
		symbol: 'Flame & Sandals',
		scripture: 'Exodus 3:5',
		verse: 'And he said: Come not nigh hither, put off the shoes from thy feet: for the place whereon thou standest is holy ground.',
		story: 'When Moses stepped closer to the glowing bush, God asked him to take off his sandals because he was standing on holy ground. God chose Moses to lead His people out of sadness into freedom.',
		lookFor: 'The little orange flames in the green tree, and Moses taking off his shoes.',
		art: '09-burning-bush.jpg',
		w: 800,
		h: 1175,
		artCredit: 'Master of the Triumphs of Petrarch · Moses and the Burning Bush (book of hours, c. 1503)'
	},
	{
		day: 10,
		title: 'The Passover Lamb',
		symbol: 'Little White Lamb',
		scripture: 'Exodus 12:5',
		verse: 'And it shall be a lamb without blemish, a male, of one year.',
		story: 'On the night God rescued His people from Egypt, every family gathered indoors and shared a quiet meal around a gentle lamb. Long afterward, Jesus became the true Lamb of God who saves us forever.',
		lookFor: 'The family standing round the table with walking staffs in their hands, ready to travel, and the lamb on the silver dish.',
		// commons.wikimedia.org/wiki/File:Dieric_Bouts_-_The_Feast_of_the_Passover_-_WGA03013.jpg
		art: '10-passover.jpg',
		w: 1264,
		h: 1600,
		artCredit: 'Dieric Bouts · The Feast of the Passover (St. Peter’s Church, Leuven)'
	},
	{
		day: 11,
		title: 'The Ten Commandments',
		symbol: 'Two Stone Tablets',
		scripture: 'Exodus 20:12',
		verse: 'Honour thy father and thy mother, that thou mayest be longlived upon the land which the Lord thy God will give thee.',
		story: 'High on Mount Sinai, God gave Moses two stone tablets with ten wise rules to help people love God and be kind to one another—including loving and listening to Mama and Papa!',
		lookFor: 'Moses holding the stone tablets. Number 4, at the top of the right-hand one, is “Honour thy father and thy mother” (written in French).',
		// commons.wikimedia.org/wiki/File:Philippe_de_Champaigne_-_Moses_Presenting_the_Tablets_of_the_Law_-_c._1648.jpg
		art: '11-commandments.jpg',
		w: 1234,
		h: 1600,
		artCredit: 'Philippe de Champaigne · Moses Presenting the Tablets of the Law (Milwaukee Art Museum)'
	},
	{
		day: 12,
		title: 'Ruth Gathers Golden Grain',
		symbol: 'Sheaf of Wheat',
		scripture: 'Ruth 1:16',
		verse: 'Whithersoever thou shalt go, I will go: and where thou shalt dwell, I also will dwell. Thy people shall be my people, and thy God my God.',
		story: 'Sweet Ruth worked hard in the sunny golden wheat fields to take care of her mother-in-law Naomi. God blessed Ruth’s faithful love so much that she became the great-grandmother of King David—and part of Jesus’ own family!',
		lookFor: 'Ruth with her bundle of golden wheat, and kind Boaz coming to greet her.',
		// commons.wikimedia.org/wiki/File:Julius_Schnorr_von_Carolsfeld-_Ruth_im_Feld_des_Boaz.jpg
		art: '12-ruth.jpg',
		w: 1600,
		h: 1351,
		artCredit: 'Julius Schnorr von Carolsfeld · Ruth in Boaz’s Field, 1828 (National Gallery, London)'
	},
	{
		day: 13,
		title: 'St. Lucy & the Light of Jesse’s Tree',
		symbol: 'Sprouting Branch',
		scripture: 'Isaias 11:1',
		verse: 'And there shall come forth a rod out of the root of Jesse, and a flower shall rise up out of his root.',
		story: 'Even in cold winter, when a tree stump looks bare, God can make a fresh green branch and a bright flower grow right out of it! Today is also St. Lucy’s Day—she carried bright candles in the dark to bring food to the poor.',
		lookFor: 'St. Lucy’s shining golden halo, and the palm branch she holds.',
		art: '13-lucy.jpg',
		w: 1111,
		h: 1600,
		artCredit: 'Francesco del Cossa · Saint Lucy (National Gallery of Art, Washington)'
	},
	{
		day: 14,
		title: 'David the Shepherd & His Harp',
		symbol: 'Golden Harp',
		scripture: 'Psalm 22:1',
		verse: 'The Lord ruleth me: and I shall want nothing.',
		story: 'Before David became a great king, he was a little shepherd boy watching his sheep on the green hills of Bethlehem and playing sweet songs to God on his harp. Jesus would be born in David’s very same town!',
		lookFor: 'King David’s hands gently plucking the strings of his harp.',
		art: '14-david.jpg',
		w: 1200,
		h: 1499,
		artCredit: 'Gerard van Honthorst · King David Playing the Harp, 1622 (Centraal Museum, Utrecht)'
	},
	{
		day: 15,
		title: 'King Solomon’s Golden Temple',
		symbol: 'Golden Temple',
		scripture: '3 Kings 3:9',
		verse: 'Give therefore to thy servant an understanding heart, to judge thy people, and discern between good and evil.',
		story: 'When God asked young King Solomon what gift he wanted most, Solomon didn’t ask for toys or gold—he asked for a wise, good heart! Then he built a gleaming stone and gold house where people could come and pray to God.',
		lookFor: 'King Solomon kneeling to pray, and the white dove in the dark blue cloud.',
		// commons.wikimedia.org/wiki/File:Willem_Vrelant_(Flemish,_died_1481,_active_1454_-_1481)_-_Solomon_Praying_to_the_Holy_Spirit_-_Google_Art_Project.jpg
		// (the miniature, without the page around it)
		art: '15-solomon.jpg',
		w: 1129,
		h: 1600,
		artCredit: 'Willem Vrelant · Solomon Praying, Arenberg Hours (J. Paul Getty Museum)'
	},
	{
		day: 16,
		title: 'Elijah Hears God’s Gentle Whisper',
		symbol: 'Chariot & Soft Breeze',
		scripture: '3 Kings 19:12',
		verse: 'And after the earthquake a fire: the Lord is not in the fire, and after the fire a whistling of a gentle air.',
		story: 'The prophet Elijah waited on a mountain to hear God. First came a mighty wind, then an earthquake, then a bright fire—but God wasn’t in the loud noises. God came in a tiny, soft whisper!',
		lookFor: 'Elijah hiding his face in his cloak while the wind and fire rush past, and God coming quietly in the light above.',
		// commons.wikimedia.org/wiki/File:Schnorr_von_Carolsfeld_Bibel_in_Bildern_1860_117.png
		art: '16-elijah.jpg',
		w: 1083,
		h: 919,
		artCredit: 'Julius Schnorr von Carolsfeld · Elijah on Mount Horeb (The Bible in Pictures, 1860)'
	},
	{
		day: 17,
		title: 'Isaiah Promises Emmanuel',
		symbol: 'Scroll of Prophecy',
		scripture: 'Isaias 7:14',
		verse: 'Therefore the Lord himself shall give you a sign. Behold a virgin shall conceive, and bear a son, and his name shall be called Emmanuel.',
		story: 'Today the special O Antiphons begin! Long before Christmas, the prophet Isaiah wrote on his scroll that a little Child would be born named Emmanuel—which means “God is with us.”',
		lookFor: 'Isaiah holding his book while a little angel calls to him over his shoulder.',
		art: '17-isaiah.jpg',
		w: 1067,
		h: 1600,
		artCredit: 'Michelangelo · The Prophet Isaiah (Sistine Chapel)'
	},
	{
		day: 18,
		title: 'Jonah & the Great Fish',
		symbol: 'Whale & Waves',
		scripture: 'Jonas 2:1',
		verse: 'Now the Lord prepared a great fish to swallow up Jonas: and Jonas was in the belly of the fish three days and three nights.',
		story: 'When Jonah tried to sail away instead of obeying God, a huge storm rolled in and a giant fish swallowed him right up! Inside the whale’s belly Jonah prayed, and God brought him safely back to the sandy shore.',
		lookFor: 'The giant splashing waves, and the great fish swimming off as Jonah reaches the shore.',
		art: '18-jonah.jpg',
		w: 1200,
		h: 1474,
		artCredit: 'Gustave Doré · Jonah Cast Forth by the Whale (Doré Bible, 1866)'
	},
	{
		day: 19,
		title: 'The Root of Jesse',
		symbol: 'Jesse Tree Blossom',
		scripture: 'Isaias 11:10',
		verse: 'In that day the root of Jesse, who standeth for an ensign of the people, him the Gentiles shall beseech, and his sepulchre shall be glorious.',
		story: 'We are almost at Christmas! Just like a family tree connects grandparents, parents, and children, the Jesse Tree connects all of God’s faithful friends right up to Mary, Joseph, and Baby Jesus.',
		lookFor: 'Jesse asleep in his red hat, and the kings sitting in the silver branches, climbing up toward Mary and Baby Jesus.',
		art: '19-jesse.jpg',
		w: 904,
		h: 1280,
		artCredit: 'Master of James IV of Scotland · The Tree of Jesse, Spinola Hours (J. Paul Getty Museum)'
	},
	{
		day: 20,
		title: 'Daniel & the Sleepy Lions',
		symbol: 'Gentle Lions',
		scripture: 'Daniel 6:22',
		verse: 'My God hath sent his angel, and hath shut up the mouths of the lions, and they have not hurt me.',
		story: 'Daniel prayed to God three times every single day—even when a king tried to stop him and put him in a den of big roaring lions! God sent His angel to keep every lion calm and quiet all night long.',
		lookFor: 'All the big lions pacing quietly while brave Daniel stands calm.',
		art: '20-daniel.jpg',
		w: 1200,
		h: 772,
		artCredit: 'Briton Rivière · Daniel’s Answer to the King, 1890 (Manchester Art Gallery)'
	},
	{
		day: 21,
		title: 'St. John the Baptist Points the Way',
		symbol: 'Little Lamb & Shell',
		scripture: 'St. Matthew 3:3',
		verse: 'For this is he that was spoken of by Isaias the prophet, saying: A voice of one crying in the desert, Prepare ye the way of the Lord, make straight his paths.',
		story: 'Jesus’ cousin John lived out in the wild desert, wearing camel’s hair and telling everyone the happiest news: “Get ready! Jesus is coming very soon!” Look how his little lamb snuggles up beside him.',
		lookFor: 'The little fuzzy lamb resting right beside young St. John.',
		art: '21-john-baptist.jpg',
		w: 1200,
		h: 1440,
		artCredit: 'Bartolomé Esteban Murillo · St. John the Baptist as a Child (Prado)'
	},
	{
		day: 22,
		title: 'St. Joseph the Faithful Carpenter',
		symbol: 'Carpenter’s Square & Lily',
		scripture: 'St. Matthew 1:20',
		verse: 'Joseph, son of David, fear not to take unto thee Mary thy wife, for that which is conceived in her, is of the Holy Ghost.',
		story: 'St. Joseph was a strong, quiet carpenter who worked with wood and tools. When an angel spoke to him in a dream, Joseph took loving care of Mary and became the best earthly father for Baby Jesus.',
		lookFor: 'St. Joseph’s gentle arms holding little Jesus.',
		art: '22-joseph.jpg',
		w: 1280,
		h: 1541,
		artCredit: 'Guido Reni · Saint Joseph with the Christ Child'
	},
	{
		day: 23,
		title: 'Mary Says Yes to the Angel',
		symbol: 'White Lily',
		scripture: 'St. Luke 1:38',
		verse: 'And Mary said: Behold the handmaid of the Lord; be it done to me according to thy word.',
		story: 'The Archangel Gabriel flew down from heaven to a quiet house in Nazareth and greeted Mary: “Hail, full of grace!” Mary smiled and said a whole-hearted “Yes!” to becoming the Mother of Jesus.',
		lookFor: 'The angel’s golden wings, and Mary’s hands folded over her heart.',
		// commons.wikimedia.org/wiki/File:La_Anunciación,_by_Fra_Angelico,_from_Prado_in_Google_Earth_-_main_panel.jpg
		art: '23-annunciation.jpg',
		w: 1600,
		h: 1272,
		artCredit: 'Fra Angelico · The Annunciation (Prado)'
	},
	{
		day: 24,
		title: 'The Journey to Bethlehem',
		symbol: 'Shining Star',
		scripture: 'Micheas 5:2',
		verse: 'And thou, Bethlehem Ephrata, art a little one among the thousands of Juda: out of thee shall he come forth unto me that is to be the ruler in Israel.',
		story: 'Tonight is Christmas Eve! Mary and Joseph travelled all the way to little Bethlehem to be counted, just as the emperor had ordered. The town was so full that there was no room for them at the inn—and tonight Baby Jesus will be born!',
		lookFor: 'They are small, near the bottom on the right: can you find Mary wrapped in her cloak on the donkey, and Joseph walking ahead of her into snowy Bethlehem?',
		// commons.wikimedia.org/wiki/File:Pieter_Bruegel_the_Elder_-_The_Numbering_at_Bethlehem_-_Google_Art_Project.jpg
		art: '24-bethlehem.jpg',
		w: 1600,
		h: 1109,
		artCredit: 'Pieter Bruegel the Elder · The Census at Bethlehem, 1566 (Royal Museums of Fine Arts, Brussels)'
	},
	{
		day: 25,
		title: 'The Nativity — Jesus Is Born!',
		symbol: 'Baby Jesus in the Manger',
		scripture: 'St. Luke 2:11',
		verse: 'For, this day, is born to you a Saviour, who is Christ the Lord, in the city of David.',
		story: 'Merry Christmas! Every single story on our Jesse Tree has come true tonight! Baby Jesus lies wrapped in warm swaddling clothes in the manger while Mary, Joseph, the shepherds, and the angels sing “Glory to God in the highest!”',
		lookFor: 'Baby Jesus shining softly in the manger while Mary, Joseph, and the shepherds gaze at Him.',
		art: '25-nativity.jpg',
		w: 1280,
		h: 1052,
		artCredit: 'Gerard van Honthorst · Adoration of the Shepherds (Uffizi)'
	}
]);

/** The Jesse Tree day (1–25) for a date "YYYY-MM-DD": December 1 to 25 of any year, and null on every other day. */
export function jesseDayForDate(isoDate: string): number | null {
	const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(isoDate);
	if (!m || m[1] !== '12') return null;
	const day = Number(m[2]);
	return day >= 1 && day <= 25 ? day : null;
}
