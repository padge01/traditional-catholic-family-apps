export interface SaintCard {
	art: string;
	artCredit: string;
	story: string;
	lookFor: string;
	invocation: string;
	featured?: boolean;
	/** A card written for this very day (not one of the shared seasonal or saint paintings). */
	curated?: boolean;
}

interface CuratedEntry extends SaintCard {
	match: RegExp;
}

const CURATED: CuratedEntry[] = [
	// The great days of the temporal cycle come first, so a saint's name in a subtitle never wins.
	{
		match: /^Ash Wednesday/i,
		art: 'sorrowful-1-agony.jpg',
		artCredit: 'Carl Bloch · Jesus in the Garden',
		story: 'Today Lent begins! The priest marks a little cross of ashes on our foreheads and whispers, “Remember, man, that thou art dust.” For forty days we pray a little more, give to others, and make room in our hearts for Jesus.',
		lookFor: 'See how Jesus kneels to pray to His Father—can you fold your hands and kneel with Him?',
		invocation: 'Jesus, make our hearts new this Lent!',
		featured: true
	},
	{
		match: /^Palm Sunday/i,
		art: 'sorrowful-3-crowning.jpg',
		artCredit: 'Carl Bloch · Christ with the Crown of Thorns',
		story: 'Jesus rode a gentle little donkey into Jerusalem, and the children waved palm branches and sang “Hosanna to the Son of David!” Today we carry blessed palms and begin Holy Week, the holiest week of the whole year.',
		lookFor: 'The crowd cheered for a King—can you see that this King wears a crown of thorns because He loves us?',
		invocation: 'Hosanna to the Son of David!',
		featured: true
	},
	{
		match: /^Holy Thursday|Maundy Thursday|Thursday of the Lord’s Supper/i,
		art: 'prayer-grace.jpg',
		artCredit: 'Rembrandt · Supper at Emmaus',
		story: 'At the Last Supper, Jesus washed His friends’ feet and then took bread and wine and said, “This is My Body … This is My Blood.” He gave us the Holy Eucharist and the priesthood, so He can stay with us at every Mass.',
		lookFor: 'Can you find the bread in Jesus’ hands, glowing in the warm light?',
		invocation: 'O Sacrament most holy, O Sacrament divine!',
		featured: true
	},
	{
		match: /^Good Friday/i,
		art: 'sorrowful-5-crucifixion.jpg',
		artCredit: 'Diego Velázquez · Christ Crucified',
		story: 'Today Jesus died on the Cross for us. The church is bare and quiet, and we kneel to kiss the Cross, because by His holy Cross Jesus opened the gates of Heaven for every single child.',
		lookFor: 'Look at Jesus’ arms stretched wide—that is how much He loves you.',
		invocation: 'We adore Thee, O Christ, and we bless Thee, because by Thy holy Cross Thou hast redeemed the world.',
		featured: true
	},
	{
		match: /^Holy Saturday/i,
		art: 'sorrowful-5-crucifixion.jpg',
		artCredit: 'Diego Velázquez · Christ Crucified',
		story: 'Today Jesus rests in the tomb, and the whole Church waits quietly with Mary, trusting God’s promise. Tonight, in the dark church, a new fire is lit and the Easter candle shines: Jesus is coming back to life!',
		lookFor: 'See how quiet and still this painting is—can you sit very still and wait with Mary for Easter?',
		invocation: 'Holy Mary, teach us to trust and wait.',
		featured: true
	},
	{
		match: /^Corpus Christi/i,
		art: 'prayer-grace.jpg',
		artCredit: 'Rembrandt · Supper at Emmaus',
		story: 'Corpus Christi means “the Body of Christ.” Today the priest carries the Holy Eucharist through the streets in a golden monstrance, and families scatter flower petals and sing, because Jesus is really there with us.',
		lookFor: 'Can you find the bread that Jesus is blessing for His friends?',
		invocation: 'O Sacrament most holy, O Sacrament divine, all praise and all thanksgiving be every moment Thine!',
		featured: true
	},
	{
		match: /Sacred Heart of Jesus/i,
		art: 'sorrowful-5-crucifixion.jpg',
		artCredit: 'Diego Velázquez · Christ Crucified',
		story: 'Today we honour the Sacred Heart of Jesus, burning with love for everyone. On the Cross His Heart was opened for us, and He promised to bless every home where a picture of His Heart is honoured.',
		lookFor: 'Look at Jesus’ open arms—can you put your hand on your own heart and give it to Him?',
		invocation: 'Sacred Heart of Jesus, we place all our trust in Thee!',
		featured: true
	},
	{
		match: /^All Souls/i,
		art: 'glorious-1-resurrection.jpg',
		artCredit: 'Carl Bloch · The Resurrection',
		story: 'Today we pray for all the people who have died and are getting ready for Heaven in Purgatory. Our prayers help them, and one day Jesus will raise everyone who loves Him to shine with Him forever.',
		lookFor: 'Look at the bright light of Heaven shining around the risen Jesus—that is where we pray they will go!',
		invocation: 'Eternal rest grant unto them, O Lord, and let perpetual light shine upon them.',
		featured: true
	},
	{
		match: /^Christ the King/i,
		art: 'glorious-2-ascension.jpg',
		artCredit: 'John Singleton Copley · The Ascension',
		story: 'Jesus is the King of Heaven and earth, of every country and every family—and of every child’s heart! His kingdom is not made of gold and soldiers but of love, truth, and peace.',
		lookFor: 'Can you see Jesus rising in glory, lifting His hands to bless His people like a kind King?',
		invocation: 'Christ conquers! Christ reigns! Christ commands!',
		featured: true
	},
	{
		match: /Catherine of Alexandria/i,
		art: 'saint-catherine.jpg',
		artCredit: 'Raphael · Saint Catherine of Alexandria',
		story: 'Saint Catherine was a brave, wise princess who loved Jesus with all her heart. Even when proud kings tried to make her forget God, she looked up to Heaven and stayed faithful.',
		lookFor: 'Can you point to her golden wheel and look at her eyes turning up toward the light?',
		invocation: 'Saint Catherine, pray for us!',
		featured: true
	},
	{
		match: /\bSt\.?\s+Andrew\b(?!\s+(?:Avellino|Corsini))/i,
		art: 'saint-andrew.jpg',
		artCredit: 'Murillo · Saint Andrew the Apostle',
		story: 'Saint Andrew was a fisherman who dropped his nets the moment Jesus called him! He ran straight to bring his brother Peter to meet Our Lord.',
		lookFor: 'Can you see the X-shaped cross of Saint Andrew and the angels above?',
		invocation: 'Saint Andrew, pray for us!',
		featured: true
	},
	{
		match: /Francis Xavier/i,
		art: 'glorious-3-pentecost.jpg',
		artCredit: 'El Greco · Pentecost',
		story: 'Saint Francis Xavier sailed across wide oceans in wooden ships to tell children far away about Jesus. He rang a little bell in the streets so families would come learn their prayers.',
		lookFor: 'Count the bright tongues of fire coming down from Heaven!',
		invocation: 'Saint Francis Xavier, pray for us!'
	},
	{
		match: /\bSt\.?\s+Barbara\b/i,
		art: 'saint-catherine.jpg',
		artCredit: 'Raphael · Virgin and Martyr',
		story: 'Saint Barbara built three windows in her tower to remember the Father, the Son, and the Holy Ghost. She was brave and joyful even in a dark storm.',
		lookFor: 'Can you count to three on your fingers for the Holy Trinity?',
		invocation: 'Saint Barbara, pray for us!'
	},
	{
		match: /\bSt\.?\s+Nicholas\b(?!\s+of\s+Tolentino)/i,
		art: 'saint-nicholas.jpg',
		artCredit: 'Fra Angelico · Saint Nicholas of Bari',
		story: 'Saint Nicholas was a kind bishop who secretly left gifts of gold in the night for poor families! He loved helping children and giving quietly so only God would know.',
		lookFor: 'Look closely at Bishop Nicholas—can you spot his tall bishop’s hat?',
		invocation: 'Saint Nicholas, pray for us!',
		featured: true
	},
	{
		match: /\bSt\.?\s+Ambrose\b/i,
		art: 'saint-nicholas.jpg',
		artCredit: 'Fra Angelico · Holy Bishop',
		story: 'Saint Ambrose was a gentle bishop whose words were as sweet as honey! He taught people to sing beautiful hymns to God in church.',
		lookFor: 'Can you hum a soft, happy song like Saint Ambrose’s choir?',
		invocation: 'Saint Ambrose, pray for us!'
	},
	{
		match: /Immaculate Conception/i,
		art: 'saint-immaculate.jpg',
		artCredit: 'Murillo · The Immaculate Conception',
		story: 'From the very first moment of her life, God kept Mary completely pure and full of grace so she could become the Mother of Jesus. She shines brighter than the moon and stars!',
		lookFor: 'Can you find the crescent moon under Mary’s feet and all the little angels around her?',
		invocation: 'O Mary, conceived without sin, pray for us who have recourse to thee!',
		featured: true
	},
	{
		match: /\bSt\.?\s+Lucy\b/i,
		art: 'saint-lucy.jpg',
		artCredit: 'Francesco del Cossa · Saint Lucy',
		story: 'Saint Lucy’s name means “Light”! She carried food to hiding Christians in the dark by wearing candles in a wreath on her head, shining Jesus’s light into the winter night.',
		lookFor: 'Look at the bright flowers and golden light around Saint Lucy!',
		invocation: 'Saint Lucy, pray for us!',
		featured: true
	},
	{
		match: /Nativity of (?:Our Lord|the Lord)|Christmas Day|\bChristmas\b(?!.*(?:Vigil|Octave|After|Sunday))/i,
		art: 'joyful-3-nativity.jpg',
		artCredit: 'Gerard van Honthorst · Adoration of the Shepherds',
		story: 'Jesus is born in Bethlehem! Mary and Joseph wrap the tiny Baby King in swaddling clothes and lay Him in a manger while shepherds come tiptoeing to adore Him.',
		lookFor: 'Can you point to Baby Jesus glowing in the straw and see Mary smiling down at Him?',
		invocation: 'Glory to God in the highest! Come, let us adore Him!',
		featured: true
	},
	{
		match: /\bSt\.?\s+Stephen\b(?!\s+(?:I|King|of))/i,
		art: 'saint-stephen.jpg',
		artCredit: 'Fra Angelico · Saint Stephen',
		story: 'Saint Stephen was the very first martyr—a kind helper who fed the hungry and forgave everyone who hurt him. As he looked up, he saw Jesus standing in Heaven waiting for him.',
		lookFor: 'Look at Saint Stephen’s bright vestment and peaceful face!',
		invocation: 'Saint Stephen, pray for us!',
		featured: true
	},
	{
		match: /Holy Innocents/i,
		art: 'prayer-virgin-child.jpg',
		artCredit: 'Bouguereau · Song of the Angels',
		story: 'Today the Church remembers the little babies of Bethlehem who went straight to Heaven to play with the angels around God’s throne.',
		lookFor: 'Can you count the angels playing music for Baby Jesus?',
		invocation: 'Holy Innocents, pray for us!'
	},
	{
		match: /Circumcision of the Lord|Octave Day of Christmas|Holy Name of Jesus/i,
		art: 'prayer-holy-family.jpg',
		artCredit: 'Murillo · The Holy Family with a Little Bird',
		story: 'Eight days after Christmas, Mary and Joseph gave their Baby His holy name: JESUS, which means “God saves.” Even a little bird loves being near the Holy Family!',
		lookFor: 'Can you find the little dog and the tiny bird in Baby Jesus’s hand?',
		invocation: 'Sweet Name of Jesus, bless our home!'
	},
	{
		match: /^The Epiphany|Epiphany of the Lord/i,
		art: 'saint-epiphany.jpg',
		artCredit: 'Gentile da Fabriano · Adoration of the Magi',
		story: 'Three Wise Kings followed a shining star all the way from the East to find Baby Jesus! They knelt down and brought Him golden gifts of gold, frankincense, and myrrh.',
		lookFor: 'Can you find the three kings wearing their golden crowns—and can you spot any horses or camels?',
		invocation: 'We have seen His star in the East and have come to adore Him!',
		featured: true
	},
	{
		match: /Holy Family/i,
		art: 'prayer-holy-family.jpg',
		artCredit: 'Murillo · The Holy Family with a Little Bird',
		story: 'Jesus, Mary, and Joseph lived together in a quiet little house in Nazareth. Joseph worked with wood, Mary cared for the home, and little Jesus helped them with a joyful heart.',
		lookFor: 'Can you point to Saint Joseph, Mama Mary, and little Jesus?',
		invocation: 'Jesus, Mary, and Joseph, bless our family!',
		featured: true
	},
	{
		match: /\bSt\.?\s+Agnes\b/i,
		art: 'saint-agnes.jpg',
		artCredit: 'Andrea del Sarto · Saint Agnes',
		story: 'Saint Agnes was a young girl who loved Jesus more than all the treasures in the world. Her name sounds like the Latin word for “little lamb,” because she was gentle and pure.',
		lookFor: 'Can you find the soft white lamb resting right beside Saint Agnes?',
		invocation: 'Saint Agnes, pray for us!',
		featured: true
	},
	{
		match: /Purification|Candlemas/i,
		art: 'joyful-4-presentation.jpg',
		artCredit: 'Fra Angelico · Presentation in the Temple',
		story: 'Mary and Joseph carried Baby Jesus into the Temple, and old Simeon held Him up and called Him “a Light for the whole world.” Today the Church blesses candles!',
		lookFor: 'Can you point to Baby Jesus being held carefully in the Temple?',
		invocation: 'Jesus, Light of the World, shine in our hearts!'
	},
	{
		match: /\bSt\.?\s+Joseph\b(?!\s+(?:of|Calasanctius))/i,
		art: 'saint-joseph.jpg',
		artCredit: 'Guido Reni · Saint Joseph with the Christ Child',
		story: 'Saint Joseph was the strong, gentle foster-father who guarded Mary and taught little Jesus how to saw and hammer wood. He always listened to God’s angels right away.',
		lookFor: 'Look how gently Saint Joseph holds Baby Jesus in his arms!',
		invocation: 'Saint Joseph, guardian of our home, pray for us!',
		featured: true
	},
	{
		match: /Annunciation/i,
		art: 'joyful-1-annunciation.jpg',
		artCredit: 'Fra Angelico · The Annunciation',
		story: 'The Angel Gabriel flew down from Heaven to ask Mary if she would be the Mother of Jesus. Mary bowed her head and said “Yes” to God with all her heart!',
		lookFor: 'Can you see the angel’s rainbow-colored wings and Mary bowing gently?',
		invocation: 'Hail Mary, full of grace, the Lord is with thee!',
		featured: true
	},
	{
		match: /\bSt\.?\s+George\b/i,
		art: 'saint-george.jpg',
		artCredit: 'Raphael · Saint George and the Dragon',
		story: 'Saint George was a brave Christian knight who trusted God and rescued a frightened town from a fierce dragon. He shows us how to be courageous and protect the weak!',
		lookFor: 'Can you spot Saint George’s white horse and the dragon down below?',
		invocation: 'Saint George, pray for us!',
		featured: true
	},
	{
		match: /^Easter Sunday|Resurrection of the Lord/i,
		art: 'glorious-1-resurrection.jpg',
		artCredit: 'Carl Bloch · The Resurrection',
		story: 'Alleluia! Jesus is alive! On Easter morning, the heavy stone rolled away and Jesus rose shining brighter than the sun—forever triumphant over darkness.',
		lookFor: 'Look at the bright light shining around Jesus and the angels kneeling beside Him!',
		invocation: 'Alleluia! He is truly risen!',
		featured: true
	},
	{
		match: /^The Ascension|Ascension of the Lord/i,
		art: 'glorious-2-ascension.jpg',
		artCredit: 'John Singleton Copley · The Ascension',
		story: 'Jesus blessed His friends one more time and rose up into the clouds of Heaven to prepare a joyful home for all of us—promising to stay close to us always.',
		lookFor: 'Can you see Jesus lifting His hands to bless His friends below?',
		invocation: 'Lord Jesus, lift our hearts up to Heaven!'
	},
	{
		match: /^Pentecost\b|Pentecost Sunday|Whit\s*Sunday/i,
		art: 'glorious-3-pentecost.jpg',
		artCredit: 'El Greco · Pentecost',
		story: 'Like a rushing wind and gentle tongues of fire, the Holy Ghost came down upon Mary and the Apostles, filling them with courage and joy to tell the whole world about Jesus!',
		lookFor: 'Can you find the bright white dove at the top and count the little flames?',
		invocation: 'Come, Holy Ghost, fill the hearts of Thy faithful!'
	},
	{
		match: /Visitation of the Blessed Virgin/i,
		art: 'joyful-2-visitation.jpg',
		artCredit: 'Ghirlandaio · The Visitation',
		story: 'Mary hurried over the hills to help her older cousin Elizabeth. The moment Mary said hello, little baby Saint John leaped for joy inside his mama!',
		lookFor: 'Look at Mary and Elizabeth holding hands and smiling at each other!',
		invocation: 'My soul doth magnify the Lord!'
	},
	{
		match: /Assumption of the Blessed Virgin/i,
		art: 'glorious-4-assumption.jpg',
		artCredit: 'Veronese · Assumption of the Virgin',
		story: 'When Mary’s days on earth were finished, Jesus sent His angels to lift her body and soul right up into Heaven to be crowned Queen beside Him!',
		lookFor: 'Look at Mary rising into the golden clouds with angels all around!',
		invocation: 'Queen Assumed into Heaven, pray for us!',
		featured: true
	},
	{
		match: /St\.?\s+Michael|Dedication of St\.?\s+Michael/i,
		art: 'saint-michael.jpg',
		artCredit: 'Guido Reni · Archangel Michael',
		story: 'Saint Michael is the captain of all God’s holy angels! His name means “Who is like God?”—and he stands guard over every Catholic home and child.',
		lookFor: 'Can you point to Saint Michael’s strong wings and shining shield?',
		invocation: 'Saint Michael the Archangel, defend us in battle!',
		featured: true
	},
	{
		match: /Guardian Angels/i,
		art: 'prayer-guardian-angel.jpg',
		artCredit: 'Bernhard Plockhorst · Guardian Angel',
		story: 'God gives every single person—including you!—a special Guardian Angel who never sleeps and walks right beside us to guide and protect us every day.',
		lookFor: 'Look at how carefully the Guardian Angel watches over the two little children!',
		invocation: 'Angel of God, my guardian dear, ever this day be at my side!',
		featured: true
	},
	{
		match: /Francis of Assisi/i,
		art: 'saint-francis.jpg',
		artCredit: 'Giotto · Saint Francis Preaching to the Birds',
		story: 'Saint Francis loved every creature God made—calling the sun his brother and the little birds his sisters! He even built the very first Christmas Nativity crib so families could see Baby Jesus.',
		lookFor: 'Can you count all the little birds listening quietly to Saint Francis?',
		invocation: 'Saint Francis of Assisi, pray for us!',
		featured: true
	},
	{
		match: /Most Holy Rosary|Our Lady of the Rosary/i,
		art: 'glorious-5-coronation.jpg',
		artCredit: 'Velázquez · Coronation of the Virgin',
		story: 'Today we celebrate the Holy Rosary—a bouquet of spiritual roses we give to Mama Mary every time we pray our Hail Marys and think about the life of Jesus.',
		lookFor: 'Can you see the crown of flowers being placed on Mary’s head?',
		invocation: 'Queen of the Most Holy Rosary, pray for us!',
		featured: true
	},
	{
		match: /^All Saints$/i,
		art: 'glorious-5-coronation.jpg',
		artCredit: 'Velázquez · Coronation of the Virgin',
		story: 'Today we cheer for ALL the saints in Heaven—both the famous ones and the quiet ones nobody knows on earth—all smiling together with Jesus and Mary!',
		lookFor: 'Look at all the golden light shining from Heaven!',
		invocation: 'All ye holy men and women, saints of God, pray for us!'
	}
];

/** Favourite feasts, by month-day, resolved against the year being viewed (favoriteDate). */
export const FAVORITE_SAINTS: { md: string; label: string }[] = [
	{ md: '01-06', label: 'Epiphany' },
	{ md: '03-19', label: 'St. Joseph' },
	{ md: '04-23', label: 'St. George' },
	{ md: '09-29', label: 'St. Michael' },
	{ md: '10-02', label: 'Guardian Angels' },
	{ md: '10-04', label: 'St. Francis' },
	{ md: '11-25', label: 'St. Catherine' },
	{ md: '12-06', label: 'St. Nicholas' },
	{ md: '12-08', label: 'Immaculate Conception' },
	{ md: '12-25', label: 'Christmas' }
];

/** A favourite's date in a given year (yyyy-mm-dd). */
export function favoriteDate(md: string, year: number): string {
	return `${year}-${md}`;
}

export function saintCardFor(opts: {
	feast: string;
	subtitle: string;
	date: string;
	season: string;
	color: string;
	kind: string;
}): SaintCard {
	const name = opts.feast;
	const full = `${opts.feast} ${opts.subtitle}`.trim();
	for (const { match, ...card } of CURATED) {
		if (match.test(name)) return { ...card, curated: true };
	}

	// Marian feasts & Saturdays of Our Lady
	if (/Our Lady|Blessed Virgin|Mary|Mother of God|Immaculate Heart|Seven Sorrows|Queenship/i.test(name)) {
		return {
			art: 'prayer-virgin-child.jpg',
			artCredit: 'Bouguereau · Song of the Angels',
			story: `Today the Church honors Mama Mary on ${name}. Whenever we smile at her and say a Hail Mary, she leads us straight by the hand to Baby Jesus.`,
			lookFor: 'Look at Baby Jesus sleeping peacefully in Mary’s arms while the angels play soft music!',
			invocation: 'Holy Mary, Mother of God, pray for us!'
		};
	}

	// Named saint fallback using clean feast name (never gluing subtitle into invocation)
	if (/^St\.|^Saint|^Ss\.|^Saints/i.test(name) || /Martyr|Bishop|Confessor|Virgin|Abbot|Pope|Apostle|Widow/i.test(opts.subtitle)) {
		const shortName = name.replace(/,.*$/, '').trim();
		if (opts.color === 'ruber' || /Martyr/i.test(full)) {
			return {
				art: 'saint-stephen.jpg',
				artCredit: 'Fra Angelico · Holy Martyr',
				story: `Today we celebrate ${shortName}, a brave friend of Jesus who wore the red color of courage and loved God more than anything in the whole world.`,
				lookFor: 'Notice the warm red color today—it reminds us of strong, brave love for Jesus!',
				invocation: `${shortName}, pray for us!`
			};
		}
		if (/Bishop|Pope|Doctor|Abbot/i.test(full)) {
			return {
				art: 'saint-nicholas.jpg',
				artCredit: 'Fra Angelico · Holy Shepherd',
				story: `Today we remember ${shortName}, a wise shepherd of God’s people who taught families how to pray, care for the poor, and walk close to Jesus.`,
				lookFor: 'Can you see the shepherd’s staff that helps guide the flock safely home?',
				invocation: `${shortName}, pray for us!`
			};
		}
		if (/Virgin|Widow/i.test(full)) {
			return {
				art: 'saint-agnes.jpg',
				artCredit: 'Andrea del Sarto · Holy Virgin',
				story: `Today we celebrate ${shortName}, a pure and joyful friend of God whose gentle heart shone like a warm candle for everyone around her.`,
				lookFor: 'Look closely at the gentle lamb—a sign of a pure, loving heart!',
				invocation: `${shortName}, pray for us!`
			};
		}
		return {
			art: 'saint-francis.jpg',
			artCredit: 'Giotto · Friend of God',
			story: `Today we celebrate ${shortName}! Every saint started out as a little child who learned to say thank you to God and be kind to others every day.`,
			lookFor: 'Can you spot the little birds listening quietly in the tree?',
			invocation: `${shortName}, pray for us!`
		};
	}

	// Seasonal feria / Sunday fallback
	if (/advent/i.test(opts.season) || /Advent/i.test(name)) {
		return {
			art: 'joyful-1-annunciation.jpg',
			artCredit: 'Fra Angelico · The Annunciation',
			story: 'It is Advent—the quiet, starry waiting time before Christmas! Just like Mary and Joseph got ready for Baby Jesus, we light candles and make room for Him in our hearts.',
			lookFor: 'Look at the violet color of waiting—and can you see the angel’s bright wings?',
			invocation: 'Come, Lord Jesus!'
		};
	}
	if (/quadragesima|passion|septuagesima/i.test(opts.season) || /Lent|Passion|Ash Wednesday|Good Friday/i.test(name)) {
		return {
			art: 'sorrowful-1-agony.jpg',
			artCredit: 'Carl Bloch · Jesus in the Garden',
			story: 'We are in the quiet, purple season before Easter, when we say extra prayers, share kindly, and thank Jesus for loving us so much.',
			lookFor: 'See the gentle angel comforting Jesus in the quiet garden.',
			invocation: 'Jesus, meek and humble of heart, make our hearts like unto Thine!'
		};
	}
	if (/pascha/i.test(opts.season) || /Easter/i.test(name)) {
		return {
			art: 'glorious-1-resurrection.jpg',
			artCredit: 'Carl Bloch · The Resurrection',
			story: 'It is bright Eastertide! For fifty joyful days the Church wears white and gold and sings Alleluia because Jesus is risen and alive forever.',
			lookFor: 'Look at the bright golden light shining all around Our Risen Lord!',
			invocation: 'Alleluia! Thanks be to God!'
		};
	}
	if (/nativ|epiph/i.test(opts.season)) {
		return {
			art: 'joyful-3-nativity.jpg',
			artCredit: 'Gerard van Honthorst · Adoration of the Shepherds',
			story: 'The light of Christmas is still shining! We visit the manger in our hearts to smile at Baby Jesus, Mary, and Joseph.',
			lookFor: 'Can you see the warm light glowing from Baby Jesus onto Mary’s face?',
			invocation: 'O come, let us adore Him!'
		};
	}

	return {
		art: 'prayer-holy-family.jpg',
		artCredit: 'Murillo · The Holy Family with a Little Bird',
		story: 'In the green growing season after Pentecost, we walk quietly with Jesus, Mary, and Joseph—growing stronger in love, kindness, and prayer each day.',
		lookFor: 'Can you find the little bird and the friendly puppy in the Holy Family’s home?',
		invocation: 'Jesus, Mary, and Joseph, bless us today!'
	};
}
