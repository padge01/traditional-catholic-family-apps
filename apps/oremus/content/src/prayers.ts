/**
 * Traditional Catholic family prayers from approved books, each with its Irish (./irish-texts.ts).
 * Prayers shared with the end of the Rosary (Angelus, Regina Caeli, St. Michael, St. Joseph) read their texts from
 * `./rosary/after-texts.ts` so there is one source of truth.
 */
import { irishPrayer, irishProse, type IrishCredit, type IrishKey, type IrishPrayer } from './irish-prayers.ts';
import { asText } from './rosary/after.ts';
import { AFTER_ROSARY } from './rosary/after-texts.ts';

export type { IrishCredit, IrishPrayer };

export type PrayerCategory = 'daily' | 'marian' | 'eucharistic' | 'devotions';
export type PrayerLanguage = 'en' | 'la' | 'ga';

export const PRAYER_LANGUAGES: { value: PrayerLanguage; label: string }[] = [
	{ value: 'en', label: 'English' },
	{ value: 'la', label: 'Latin' },
	{ value: 'ga', label: 'Gaeilge' }
];

export interface FamilyPrayer {
	id: string;
	title: string;
	when: string;
	category: PrayerCategory;
	/** A second category it also belongs to (e.g. The Angelus is both Marian and Daily). */
	also?: PrayerCategory;
	/** Shown under the title when the prayer has a seasonal form (e.g. Regina Caeli in Eastertide). */
	seasonNote?: string;
	/** Path relative to `media/` (e.g. `prayers/prayer-guardian-angel.jpg` or `rosary/joyful-1-annunciation.jpg`). */
	art: string;
	/** Natural dimensions of `art`, verified by the content build so frames reserve exact space before load. */
	w: number;
	h: number;
	artCredit: string;
	/** Plain family note explaining when/why we pray it (never set out as a prayer itself). */
	note: string;
	/** A recording to play with the prayer, path relative to `media/` (the Angelus bells). */
	sound?: PrayerSound;
	en: string;
	la: string;
	ga?: IrishPrayer;
}

export function prayerReading(prayer: FamilyPrayer, language: PrayerLanguage) {
	const irish = language === 'ga' ? prayer.ga : undefined;
	const actual: PrayerLanguage = language === 'ga' && !irish ? 'en' : language;
	return {
		language: actual,
		text: language === 'ga' ? irish?.text ?? prayer.en : prayer[language],
		irish,
		notice: actual !== language ? 'Irish unavailable. Showing English.' : undefined,
		options: prayer.ga ? PRAYER_LANGUAGES : PRAYER_LANGUAGES.filter((option) => option.value !== 'ga')
	};
}

export interface PrayerSound {
	file: string;
	/** What the button says, e.g. "Ring the bells". */
	label: string;
	credit: string;
}

/** The Angelus as rung in the Rhineland: three strokes, three times, then the bells in full. */
export const ANGELUS_BELLS: PrayerSound = {
	file: 'sounds/angelus-bells.m4a',
	label: 'Ring the bells',
	credit: 'Angelus bells of St. Mary in Lyskirchen, Cologne · recorded by Andreasdz., CC BY-SA 3.0'
};

export const PRAYER_CATEGORIES: { id: 'all' | PrayerCategory; label: string }[] = [
	{ id: 'all', label: 'All' },
	{ id: 'daily', label: 'Daily & Family' },
	{ id: 'marian', label: 'Marian' },
	{ id: 'eucharistic', label: 'Eucharistic' },
	{ id: 'devotions', label: 'Saints & Devotions' }
];

const PRAYERS: Omit<FamilyPrayer, 'ga'>[] = [
	{
		id: 'guardian-angel',
		title: 'Guardian Angel',
		when: 'Morning & Bedtime',
		category: 'daily',
		art: 'prayers/prayer-guardian-angel.jpg',
		w: 658,
		h: 917,
		artCredit: 'Bernhard Plockhorst · Guardian Angel',
		note: 'Say hello to the angel God sent to walk beside you all day and all night.',
		en: 'Angel of God, my guardian dear,\nto whom God’s love commits me here,\never this day be at my side,\nto light and guard, to rule and guide.\nAmen.',
		la: 'Ángele Dei, qui custos es mei,\nme, tibi commíssum pietáte supérna,\nhódie illúmina, custódi, rege et gubérna.\nAmen.'
	},
	{
		id: 'morning-offering',
		title: 'Morning Offering',
		when: 'Waking Up',
		category: 'daily',
		art: 'prayers/prayer-holy-family.jpg',
		w: 1080,
		h: 810,
		artCredit: 'Murillo · The Holy Family with a Little Bird',
		note: 'Offering our playtime, work, joys, and sorrows to Jesus at the start of the day.',
		en: 'O Jesus, through the Immaculate Heart of Mary,\nI offer Thee my prayers, works, joys, and sufferings of this day,\nin union with the Holy Sacrifice of the Mass throughout the world.\nAmen.',
		la: 'O Jesu, per Cor Immaculátum Maríæ,\ntibi óffero oratiónes, ópera, gáudia et passiónes huius diéi,\nin unióne cum Sancto Sacrifício Missæ per totum mundum.\nAmen.'
	},
	{
		id: 'hail-mary',
		title: 'Hail Mary',
		when: 'Anytime',
		category: 'marian',
		art: 'rosary/joyful-1-annunciation.jpg',
		w: 764,
		h: 650,
		artCredit: 'Fra Angelico · The Annunciation (Museo Diocesano, Cortona)',
		note: 'The very first greeting the Angel Gabriel brought to Our Lady.',
		en: 'Hail Mary, full of grace, the Lord is with thee;\nblessed art thou among women,\nand blessed is the fruit of thy womb, Jesus.\n\nHoly Mary, Mother of God,\npray for us sinners, now and at the hour of our death.\nAmen.',
		la: 'Ave María, grátia plena, Dóminus tecum.\nBenedícta tu in muliéribus,\net benedíctus fructus ventris tui, Jesus.\n\nSancta María, Mater Dei,\nora pro nobis peccatóribus, nunc, et in hora mortis nostræ.\nAmen.'
	},
	{
		id: 'our-father',
		title: 'Our Father',
		when: 'Anytime',
		category: 'daily',
		art: 'prayers/prayer-virgin-child.jpg',
		w: 739,
		h: 1080,
		artCredit: 'Bouguereau · Song of the Angels',
		note: 'The prayer Our Lord Himself taught His Apostles to pray.',
		en: 'Our Father, who art in heaven,\nhallowed be Thy name;\nThy kingdom come;\nThy will be done on earth as it is in heaven.\n\nGive us this day our daily bread;\nand forgive us our trespasses\nas we forgive those who trespass against us;\nand lead us not into temptation,\nbut deliver us from evil. Amen.',
		la: 'Pater noster, qui es in cælis,\nsanctificétur nomen tuum.\nAdvéniat regnum tuum.\nFiat volúntas tua, sicut in cælo et in terra.\n\nPanem nostrum quotidiánum da nobis hódie,\net dimítte nobis débita nostra\nsicut et nos dimíttimus debitóribus nostris.\nEt ne nos indúcas in tentatiónem,\nsed líbera nos a malo. Amen.'
	},
	{
		id: 'grace',
		title: 'Grace Before Meals',
		when: 'At the Table',
		category: 'daily',
		art: 'prayers/prayer-grace.jpg',
		w: 1043,
		h: 1080,
		artCredit: 'Rembrandt · Supper at Emmaus',
		note: 'Thanking God for our food and everyone gathered at the table.',
		en: 'Bless us, O Lord, and these Thy gifts,\nwhich we are about to receive from Thy bounty,\nthrough Christ our Lord.\nAmen.',
		la: 'Bénedic, Dómine, nos et hæc tua dona,\nquæ de tua largitáte sumus sumptúri.\nPer Christum Dóminum nostrum.\nAmen.'
	},
	{
		id: 'grace-after',
		title: 'Grace After Meals',
		when: 'After Eating',
		category: 'daily',
		art: 'jesse-tree/14-david.jpg',
		w: 1200,
		h: 1499,
		artCredit: 'Gerard van Honthorst · King David Playing the Harp, 1622 (Centraal Museum, Utrecht)',
		note: 'Remembering to give thanks to God once our meal is finished.',
		en: 'We give Thee thanks, Almighty God,\nfor all Thy benefits,\nwho livest and reignest world without end. Amen.\n\nMay the souls of the faithful departed,\nthrough the mercy of God, rest in peace. Amen.',
		la: 'Ágimus tibi grátias, omnípotens Deus,\npro univérsis benefíciis tuis,\nqui vivis et regnas in sæcula sæculórum. Amen.\n\nFidélium ánimæ per misericórdiam Dei requiéscant in pace. Amen.'
	},
	{
		id: 'angelus',
		title: 'The Angelus',
		when: 'Morning · Noon · Evening',
		category: 'marian',
		also: 'daily',
		art: 'prayers/prayer-angelus.jpg',
		w: 980,
		h: 804,
		artCredit: 'Jean-François Millet · The Angelus',
		note: 'When the bells ring, we pause to remember the Angel visiting Mary.',
		sound: ANGELUS_BELLS,
		en: asText(AFTER_ROSARY.angelus, 'en'),
		la: asText(AFTER_ROSARY.angelus, 'la')
	},
	{
		id: 'salve-regina',
		title: 'Salve Regina',
		when: 'Night & After Rosary',
		category: 'marian',
		art: 'rosary/glorious-5-coronation.jpg',
		w: 1280,
		h: 1704,
		artCredit: 'Velázquez · Coronation of the Virgin',
		note: 'The ancient evening hymn Catholics have sung to Our Lady for a thousand years.',
		en: 'Hail, holy Queen, Mother of mercy,\nour life, our sweetness, and our hope.\nTo thee do we cry, poor banished children of Eve.\nTo thee do we send up our sighs,\nmourning and weeping in this valley of tears.\nTurn then, most gracious advocate,\nthine eyes of mercy toward us,\nand after this our exile,\nshow unto us the blessed fruit of thy womb, Jesus.\nO clement, O loving, O sweet Virgin Mary.',
		la: 'Salve, Regína, Mater misericórdiæ,\nvita, dulcédo, et spes nostra, salve.\nAd te clamámus, éxsules fílii Hevæ.\nAd te suspirámus, geméntes et flentes\nin hac lacrimárum valle.\nEia, ergo, advocáta nostra,\nillos tuos misericórdes óculos ad nos convérte.\nEt Jesum, benedíctum fructum ventris tui,\nnobis post hoc exsílium osténde.\nO clemens, O pia, O dulcis Virgo María.'
	},
	{
		id: 'memorare',
		title: 'The Memorare',
		when: 'In Need & Marian Feasts',
		category: 'marian',
		art: 'saint-immaculate.jpg',
		w: 736,
		h: 1080,
		artCredit: 'Murillo · Immaculate Conception',
		note: 'Turning to Our Lady in every need, trusting her maternal intercession.',
		en: 'Remember, O most gracious Virgin Mary,\nthat never was it known that anyone who fled to thy protection,\nimplored thy help, or sought thy intercession was left unaided.\n\nInspired by this confidence, I fly unto thee,\nO Virgin of virgins, my Mother.\nTo thee do I come, before thee I stand, sinful and sorrowful.\nO Mother of the Word Incarnate, despise not my petitions,\nbut in thy mercy hear and answer me. Amen.',
		la: 'Memoráre, O piíssima Virgo María,\nnon esse audítum a sæculo, quemquam ad tua curréntem præsídia,\ntua implorántem auxília, tua peténtem suffrágia, esse derelíctum.\n\nEgo tali animátus confidéntia, ad te, Virgo Vírginum, Mater, curro;\nad te vénio, coram te gemens peccátor assísto.\nNoli, Mater Verbi, verba mea despícere,\nsed audi propítia et exáudi. Amen.'
	},
	{
		id: 'sub-tuum',
		title: 'Sub Tuum Praesidium',
		when: 'Oldest Marian Prayer',
		category: 'marian',
		art: 'rosary/glorious-4-assumption.jpg',
		w: 1280,
		h: 2409,
		artCredit: 'Veronese · Assumption of the Virgin',
		note: 'The oldest known prayer to Our Lady, prayed by Christians since the third century.',
		en: 'We fly to thy patronage, O holy Mother of God;\ndespise not our petitions in our necessities,\nbut deliver us always from all dangers,\nO glorious and blessed Virgin. Amen.',
		la: 'Sub tuum præsídium confúgimus, sancta Dei Génitrix;\nnostras deprecatiónes ne despícias in necessitátibus,\nsed a perículis cunctis líbera nos semper,\nVirgo gloriósa et benedícta. Amen.'
	},
	{
		id: 'alma-redemptoris',
		title: 'Alma Redemptoris Mater',
		when: 'Advent & Christmastide',
		category: 'marian',
		art: 'rosary/joyful-4-presentation.jpg',
		w: 920,
		h: 1300,
		artCredit: 'Fra Angelico · Presentation in the Temple',
		note: 'The Marian antiphon the Church sings every evening from Advent until Candlemas.',
		en: 'Loving Mother of the Redeemer, gate of heaven, star of the sea,\nassist thy people who have fallen yet strive to rise again.\nTo the wonderment of nature thou borest thy Creator,\nyet remainedst a virgin after as before,\nthou who receivedst Gabriel’s joyful greeting,\nhave pity on us poor sinners. Amen.',
		la: 'Alma Redemptóris Mater, quæ pérvia cæli porta manes,\net stella maris, succúrre cadénti súrgere qui curat pópulo:\ntu quæ genuísti, natúra miránte, tuum sanctum Genitórem:\nVirgo prius ac postérius, Gabriélis ab ore sumens illud Ave,\npeccatórum miserére. Amen.'
	},
	{
		id: 'st-michael',
		title: 'Saint Michael',
		when: 'Protection',
		category: 'devotions',
		art: 'prayers/saint-michael.jpg',
		w: 733,
		h: 1080,
		artCredit: 'Guido Reni · Archangel Michael',
		note: 'Asking the captain of the heavenly host to watch over our home and Church.',
		en: AFTER_ROSARY.stMichael.en,
		la: AFTER_ROSARY.stMichael.la
	},
	{
		id: 'st-joseph',
		title: 'Prayer to Saint Joseph',
		when: 'Wednesdays & Family',
		category: 'devotions',
		art: 'prayers/saint-joseph.jpg',
		w: 897,
		h: 1080,
		artCredit: 'Guido Reni · Saint Joseph',
		note: 'Asking St. Joseph, guardian of the Holy Family, to watch over our home.',
		en: AFTER_ROSARY.stJoseph.map((p) => p.en).join('\n\n'),
		la: AFTER_ROSARY.stJoseph.map((p) => p.la).join('\n\n')
	},
	{
		id: 'come-holy-ghost',
		title: 'Come, Holy Ghost',
		when: 'Before Study & Work',
		category: 'devotions',
		art: 'rosary/glorious-3-pentecost.jpg',
		w: 1280,
		h: 2779,
		artCredit: 'El Greco · Pentecost',
		note: 'Asking the Holy Ghost for light and wisdom before lessons or work.',
		en: 'V. Come, Holy Ghost, fill the hearts of Thy faithful,\nand kindle in them the fire of Thy love.\n\nV. Send forth Thy Spirit and they shall be created.\nR. And Thou shalt renew the face of the earth.\n\nLet us pray.\nO God, who didst instruct the hearts of the faithful by the light of the Holy Ghost,\ngrant us in the same Spirit to be truly wise and ever to rejoice in His consolation.\nThrough Christ our Lord. Amen.',
		la: 'V. Veni, Sancte Spíritus, reple tuórum corda fidélium,\net tui amóris in eis ignem accénde.\n\nV. Emítte Spíritum tuum et creabúntur.\nR. Et renovábis fáciem terræ.\n\nOrémus.\nDeus, qui corda fidélium Sancti Spíritus illustratióne docuísti:\nda nobis in eódem Spíritu recta sápere, et de ejus semper consolatióne gaudére.\nPer Christum Dóminum nostrum. Amen.'
	},
	{
		id: 'anima-christi',
		title: 'Anima Christi',
		when: 'After Holy Communion',
		category: 'eucharistic',
		art: 'rosary/sorrowful-5-crucifixion.jpg',
		w: 1280,
		h: 1909,
		artCredit: 'Diego Velázquez · Christ Crucified',
		note: 'The traditional thanksgiving prayer after receiving Our Lord at Mass.',
		en: 'Soul of Christ, sanctify me.\nBody of Christ, save me.\nBlood of Christ, inebriate me.\nWater from the side of Christ, wash me.\nPassion of Christ, strengthen me.\nO good Jesus, hear me.\nWithin Thy wounds hide me.\nSuffer me not to be separated from Thee.\nFrom the malignant enemy defend me.\nIn the hour of my death call me,\nand bid me come unto Thee,\nthat with Thy saints I may praise Thee\nfor ever and ever. Amen.',
		la: 'Ánima Christi, sanctífica me.\nCorpus Christi, salva me.\nSanguis Christi, inébria me.\nAqua láteris Christi, lava me.\nPássio Christi, confórta me.\nO bone Jesu, exáudi me.\nIntra tua vúlnera abscónde me.\nNe permíttas me separári a te.\nAb hoste malígno defénde me.\nIn hora mortis meæ voca me,\net jube me veníre ad te,\nut cum Sanctis tuis laudem te\nin sæcula sæculórum. Amen.'
	},
	{
		id: 'spiritual-communion',
		title: 'Spiritual Communion',
		when: 'When Away from Mass',
		category: 'eucharistic',
		art: 'jesse-tree/10-passover.jpg',
		w: 1264,
		h: 1600,
		artCredit: 'Dieric Bouts · The Feast of the Passover (St. Peter’s Church, Leuven)',
		note: 'St. Alphonsus Liguori’s prayer to unite our hearts with Jesus in the Blessed Sacrament.',
		en: 'My Jesus, I believe that Thou art present in the Most Holy Sacrament.\nI love Thee above all things, and I desire to receive Thee into my soul.\nSince I cannot now receive Thee sacramentally,\ncome at least spiritually into my heart.\nI embrace Thee as if Thou wert already there,\nand unite myself wholly to Thee.\nNever permit me to be separated from Thee. Amen.',
		la: 'Mi Jesu, credo te præséntem esse in Sanctíssimo Sacraménto.\nSuper ómnia te díligo, et te in ánimam meam recípere desídero.\nQuóniam vero nunc sacramentalíter te súmere non possum,\nveni saltem spirituáliter in cor meum.\nTamquam jam præséntem te ampléctor,\ntotúmque me tibi únio.\nNumquam permíttas me a te separári. Amen.'
	},
	{
		id: 'act-of-contrition',
		title: 'Act of Contrition',
		when: 'Night & Before Confession',
		category: 'daily',
		art: 'rosary/sorrowful-1-agony.jpg',
		w: 1280,
		h: 1534,
		artCredit: 'Carl Bloch · Gethsemane',
		note: 'Telling God we are truly sorry for our sins and asking His grace to amend our lives.',
		en: 'O my God, I am heartily sorry for having offended Thee,\nand I detest all my sins because of Thy just punishments,\nbut most of all because they offend Thee, my God,\nwho art all-good and deserving of all my love.\nI firmly resolve, with the help of Thy grace,\nto sin no more and to avoid the near occasions of sin. Amen.',
		la: 'Deus meus, ex toto corde meo pænitet me ómnium meórum peccatórum,\neáque detéstor, quia peccándo non solum pœnas a te juste statútas proméritus sum,\nsed præsértim quia offéndi te, summum bonum,\nac dignum qui super ómnia diligáris.\nÍdeo fírmiter propóno, adjuvánte grátia tua,\nde cétero me non peccatúrum peccandíque occasiónes próximas fugitúrum. Amen.'
	},
	{
		id: 'acts-of-virtues',
		title: 'Faith, Hope & Charity',
		when: 'Morning & Evening',
		category: 'daily',
		art: 'rosary/joyful-2-visitation.jpg',
		w: 848,
		h: 860,
		artCredit: 'Domenico Ghirlandaio · The Visitation',
		note: 'The three theological virtues: believing in God, hoping in His promises, and loving Him above all.',
		en: 'Act of Faith:\nO my God, I firmly believe that Thou art one God in three Divine Persons, Father, Son, and Holy Ghost. I believe that Thy Divine Son became man and died for our sins, and that He will come to judge the living and the dead.\n\nAct of Hope:\nO my God, relying on Thy infinite goodness and promises, I hope to obtain pardon of my sins, the help of Thy grace, and life everlasting, through the merits of Jesus Christ, my Lord and Redeemer.\n\nAct of Charity:\nO my God, I love Thee above all things, with my whole heart and soul, because Thou art all-good and worthy of all my love. I love my neighbor as myself for the love of Thee. Amen.',
		la: 'Actus Fídei:\nDómine Deus, firma fide credo et confíteor ómnia et síngula quæ sancta Ecclésia Cathólica propónit, quia tu, Deus, ea ómnia revelásti, qui es ætérna véritas et sapiéntia quæ nec fállere nec falli potest.\n\nActus Spei:\nDómine Deus, spero per grátiam tuam remissiónem ómnium peccatórum, et post hanc vitam ætérnam felicitátem me esse consecutúrum: quia tu promisísti, qui es infiníte potens, fidélis, benígnus, et miséricors.\n\nActus Caritátis:\nDómine Deus, amo te super ómnia et próximum meum propter te, quia tu es summum, infinítum, et perfectíssimum bonum, omni dilectióne dignum. Amen.'
	},
	{
		id: 'eternal-rest',
		title: 'Eternal Rest',
		when: 'For the Faithful Departed',
		category: 'devotions',
		art: 'prayers/station-14.jpg',
		w: 1280,
		h: 937,
		artCredit: 'Giandomenico Tiepolo · Entombment of Christ',
		note: 'Praying for our loved ones and all the holy souls in Purgatory.',
		en: 'V. Eternal rest grant unto them, O Lord.\nR. And let perpetual light shine upon them.\n\nV. May they rest in peace.\nR. Amen.\n\nMay their souls and the souls of all the faithful departed,\nthrough the mercy of God, rest in peace. Amen.',
		la: 'V. Réquiem ætérnam dona eis, Dómine.\nR. Et lux perpétua lúceat eis.\n\nV. Requiéscant in pace.\nR. Amen.\n\nFidélium ánimæ per misericórdiam Dei requiéscant in pace. Amen.'
	},
	{
		id: 'bedtime',
		title: 'Night Prayer',
		when: 'Bedtime',
		category: 'daily',
		art: 'rosary/joyful-3-nativity.jpg',
		w: 1280,
		h: 1052,
		artCredit: 'Gerard van Honthorst · Adoration of the Shepherds',
		note: 'A quiet prayer placing our family into God’s hands before sleep.',
		en: 'Into Thy hands, O Lord, I commend my spirit.\nKeep us, O Lord, as the apple of Thine eye;\nprotect us under the shadow of Thy wings.\n\nJesus, Mary, and Joseph, I give you my heart and my soul.\nAmen.',
		la: 'In manus tuas, Dómine,\ncomméndo spíritum meum.\nCustódi nos, Dómine, ut pupíllam óculi;\nsub umbra alárum tuárum prótege nos.\n\nJesu, María, Joseph, vobis cor et ánimam meam dono.\nAmen.'
	}
];

/** Each prayer's Irish: its own lines in ./irish-texts.ts, or the Irish of the same prayer said after the Rosary. */
const lined = (key: IrishKey) => (p: Omit<FamilyPrayer, 'ga'>) => irishPrayer(key, irishProse(key, p.en));
const IRISH: Record<string, (p: Omit<FamilyPrayer, 'ga'>) => IrishPrayer> = {
	'guardian-angel': lined('guardian-angel-family-prayers-page'),
	'morning-offering': lined('morning-offering-family-prayers-page'),
	'hail-mary': lined('hail-mary-family-prayers-page'),
	'our-father': lined('our-father-family-prayers-page'),
	grace: lined('grace-before-meals-family-prayers-page'),
	'grace-after': lined('grace-after-meals-family-prayers-page'),
	angelus: () => irishPrayer('the-angelus', asText(AFTER_ROSARY.angelus, 'ga')),
	'salve-regina': lined('salve-regina-family-prayers-page'),
	memorare: lined('the-memorare-family-prayers-page'),
	'sub-tuum': lined('sub-tuum-praesidium-family-prayers-page'),
	'alma-redemptoris': lined('alma-redemptoris-mater-family-prayers-page'),
	'st-michael': () => irishPrayer('st-michael-the-archangel', AFTER_ROSARY.stMichael.ga),
	'st-joseph': () => irishPrayer('prayer-to-st-joseph', AFTER_ROSARY.stJoseph.map((p) => p.ga).join('\n\n')),
	'come-holy-ghost': lined('come-holy-ghost-family-prayers-page'),
	'anima-christi': lined('anima-christi-family-prayers-page'),
	'spiritual-communion': lined('spiritual-communion-family-prayers-page'),
	'act-of-contrition': lined('act-of-contrition-family-prayers-page'),
	'acts-of-virtues': lined('faith-hope-charity-family-prayers-page'),
	'eternal-rest': lined('eternal-rest-family-prayers-page'),
	bedtime: lined('night-prayer-family-prayers-page')
};

export const FAMILY_PRAYERS: FamilyPrayer[] = PRAYERS.map((p) => ({ ...p, ga: IRISH[p.id](p) }));

/** In Eastertide the Regina Caeli replaces the Angelus. Words are shared with the prayers after the Rosary. */
export const REGINA_CAELI: FamilyPrayer = {
	id: 'angelus',
	title: 'Regina Caeli',
	when: 'Morning · Noon · Evening',
	category: 'marian',
	also: 'daily',
	seasonNote: 'Said instead of the Angelus from Easter until Trinity Sunday',
	art: 'rosary/glorious-1-resurrection.jpg',
	w: 1000,
	h: 1400,
	artCredit: 'Carl Bloch · The Resurrection',
	note: 'In Eastertide we rejoice with Our Lady, because her Son is risen.',
	sound: ANGELUS_BELLS,
	en: asText(AFTER_ROSARY.reginaCaeli, 'en'),
	la: asText(AFTER_ROSARY.reginaCaeli, 'la'),
	ga: irishPrayer('regina-caeli', asText(AFTER_ROSARY.reginaCaeli, 'ga'))
};

const EASTERTIDE = new Set(['paschatis', 'ascensionis', 'pentecostes']);

/** Eastertide, when the Regina Caeli is said in place of the Angelus. */
export const isEastertide = (seasonCode: string) => EASTERTIDE.has(seasonCode);

export const prayerTextKey = (prayer: FamilyPrayer) => prayer === REGINA_CAELI ? 'regina-caeli' : prayer.id;

/** The family prayers for a liturgical season: Regina Caeli replaces the Angelus in Eastertide. */
export function prayersForSeason(seasonCode: string): FamilyPrayer[] {
	if (!isEastertide(seasonCode)) return FAMILY_PRAYERS;
	return FAMILY_PRAYERS.map((p) => (p.id === 'angelus' ? REGINA_CAELI : p));
}

/** Filters a prayer list by category (`all` returns every prayer). */
export function prayersInCategory(prayers: FamilyPrayer[], category: 'all' | PrayerCategory): FamilyPrayer[] {
	if (category === 'all') return prayers;
	return prayers.filter((p) => p.category === category || p.also === category);
}

export type PrayerLine =
	| { kind: 'versicle'; text: string }
	| { kind: 'response'; text: string }
	| { kind: 'label'; text: string }
	| { kind: 'text'; text: string };

const LABEL_RE = /^(Act of [^:]+:|Actus [^:]+:|Gníomh (Creidimh|Dóchais|Carthanachta):|Let us pray\.|Orémus\.|Guímis\.)$/;

/**
 * Parses a prayer into stanzas of typed lines (`℣.` versicle, `℟.` response, rubric label, or regular text)
 * so Web and TV share one exact parser.
 */
export function prayerStanzas(text: string): PrayerLine[][] {
	return text
		.trim()
		.split(/\n{2,}/)
		.map((s) => s.trim())
		.filter(Boolean)
		.map((stanza) =>
			stanza.split('\n').map((line): PrayerLine => {
				if (/^V\.\s/.test(line)) return { kind: 'versicle', text: line.slice(3) };
				if (/^R\.\s/.test(line)) return { kind: 'response', text: line.slice(3) };
				if (LABEL_RE.test(line)) return { kind: 'label', text: line };
				return { kind: 'text', text: line };
			})
		);
}
