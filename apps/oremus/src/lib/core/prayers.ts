import { asText } from './afterRosary.js';
import { AFTER_ROSARY } from './afterRosaryTexts.js';

export type PrayerCategory = 'daily' | 'marian' | 'eucharistic' | 'devotions';

export interface FamilyPrayer {
	id: string;
	title: string;
	when: string;
	category: PrayerCategory;
	/** Shown under the title when the prayer has a seasonal form (e.g. Regina Caeli in Eastertide). */
	seasonNote?: string;
	art: string;
	artCredit: string;
	toddlerNote: string;
	en: string;
	la: string;
}

export const PRAYER_CATEGORIES: { id: 'all' | PrayerCategory; label: string }[] = [
	{ id: 'all', label: 'All Prayers' },
	{ id: 'daily', label: 'Daily & Family' },
	{ id: 'marian', label: 'Marian' },
	{ id: 'eucharistic', label: 'Eucharistic' },
	{ id: 'devotions', label: 'Saints & Devotions' }
];

export const FAMILY_PRAYERS: FamilyPrayer[] = [
	{
		id: 'guardian-angel',
		title: 'Guardian Angel',
		when: 'Morning & Bedtime',
		category: 'daily',
		art: 'prayer-guardian-angel.jpg',
		artCredit: 'Bernhard Plockhorst · Guardian Angel',
		toddlerNote: 'Say hello to the angel God sent to walk beside you all day and all night!',
		en: 'Angel of God, my guardian dear,\nto whom God’s love commits me here,\never this day be at my side,\nto light and guard, to rule and guide.\nAmen.',
		la: 'Ángele Dei, qui custos es mei,\nme, tibi commíssum pietáte supérna,\nhódie illúmina, custódi, rege et gubérna.\nAmen.'
	},
	{
		id: 'morning-offering',
		title: 'Morning Offering',
		when: 'Waking Up',
		category: 'daily',
		art: 'prayer-holy-family.jpg',
		artCredit: 'Murillo · The Holy Family with a Little Bird',
		toddlerNote: 'Give Jesus all our playtime, work, and smiles today!',
		en: 'O Jesus, through the Immaculate Heart of Mary,\nI offer Thee my prayers, works, joys, and sufferings of this day,\nin union with the Holy Sacrifice of the Mass throughout the world.\nAmen.',
		la: 'O Jesu, per Cor Immaculátum Maríæ,\ntibi óffero oratiónes, ópera, gáudia et passiónes huius diéi,\nin unióne cum Sancto Sacrifício Missæ per totum mundum.\nAmen.'
	},
	{
		id: 'hail-mary',
		title: 'Hail Mary',
		when: 'Anytime',
		category: 'marian',
		art: 'joyful-1-annunciation.jpg',
		artCredit: 'Fra Angelico · Annunciation (Prado)',
		toddlerNote: 'The very first greeting the Angel Gabriel brought to Mama Mary.',
		en: 'Hail Mary, full of grace, the Lord is with thee;\nblessed art thou among women,\nand blessed is the fruit of thy womb, Jesus.\n\nHoly Mary, Mother of God,\npray for us sinners, now and at the hour of our death.\nAmen.',
		la: 'Ave María, grátia plena, Dóminus tecum.\nBenedícta tu in muliéribus,\net benedíctus fructus ventris tui, Jesus.\n\nSancta María, Mater Dei,\nora pro nobis peccatóribus, nunc, et in hora mortis nostræ.\nAmen.'
	},
	{
		id: 'our-father',
		title: 'Our Father',
		when: 'Anytime',
		category: 'daily',
		art: 'prayer-virgin-child.jpg',
		artCredit: 'Bouguereau · Song of the Angels',
		toddlerNote: 'The special prayer Jesus Himself taught His friends to pray.',
		en: 'Our Father, who art in heaven,\nhallowed be Thy name;\nThy kingdom come;\nThy will be done on earth as it is in heaven.\n\nGive us this day our daily bread;\nand forgive us our trespasses\nas we forgive those who trespass against us;\nand lead us not into temptation,\nbut deliver us from evil. Amen.',
		la: 'Pater noster, qui es in cælis,\nsanctificétur nomen tuum.\nAdvéniat regnum tuum.\nFiat volúntas tua, sicut in cælo et in terra.\n\nPanem nostrum quotidiánum da nobis hódie,\net dimítte nobis débita nostra\nsicut et nos dimíttimus debitóribus nostris.\nEt ne nos indúcas in tentatiónem,\nsed líbera nos a malo. Amen.'
	},
	{
		id: 'grace',
		title: 'Grace Before Meals',
		when: 'At the Table',
		category: 'daily',
		art: 'prayer-grace.jpg',
		artCredit: 'Rembrandt · Supper at Emmaus',
		toddlerNote: 'Thank You, God, for our warm food and everyone at the table!',
		en: 'Bless us, O Lord, and these Thy gifts,\nwhich we are about to receive from Thy bounty,\nthrough Christ our Lord.\nAmen.',
		la: 'Bénedic, Dómine, nos et hæc tua dona,\nquæ de tua largitáte sumus sumptúri.\nPer Christum Dóminum nostrum.\nAmen.'
	},
	{
		id: 'grace-after',
		title: 'Grace After Meals',
		when: 'After Eating',
		category: 'daily',
		art: 'jesse-david-harp.jpg',
		artCredit: 'Gerard van Honthorst · King David Playing the Harp',
		toddlerNote: 'Remembering to say thank you to God after our meal is finished.',
		en: 'We give Thee thanks, Almighty God,\nfor all Thy benefits,\nwho livest and reignest world without end. Amen.\n\nMay the souls of the faithful departed,\nthrough the mercy of God, rest in peace. Amen.',
		la: 'Ágimus tibi grátias, omnípotens Deus,\npro univérsis benefíciis tuis,\nqui vivis et regnas in sæcula sæculórum. Amen.\n\nFidélium ánimæ per misericórdiam Dei requiéscant in pace. Amen.'
	},
	{
		id: 'angelus',
		title: 'The Angelus',
		when: 'Morning · Noon · Evening',
		category: 'marian',
		art: 'prayer-angelus.jpg',
		artCredit: 'Jean-François Millet · The Angelus',
		toddlerNote: 'When the bells ring, we pause to remember the Angel visiting Mary.',
		en: asText(AFTER_ROSARY.angelus, 'en'),
		la: asText(AFTER_ROSARY.angelus, 'la')
	},
	{
		id: 'salve-regina',
		title: 'Salve Regina',
		when: 'Night & After Rosary',
		category: 'marian',
		art: 'glorious-5-coronation.jpg',
		artCredit: 'Velázquez · Coronation of the Virgin',
		toddlerNote: 'The ancient bedtime hymn Catholics have sung to Mama Mary for a thousand years.',
		en: 'Hail, holy Queen, Mother of mercy,\nour life, our sweetness, and our hope.\nTo thee do we cry, poor banished children of Eve.\nTo thee do we send up our sighs,\nmourning and weeping in this valley of tears.\nTurn then, most gracious advocate,\nthine eyes of mercy toward us,\nand after this our exile,\nshow unto us the blessed fruit of thy womb, Jesus.\nO clement, O loving, O sweet Virgin Mary.',
		la: 'Salve, Regína, Mater misericórdiæ,\nvita, dulcédo, et spes nostra, salve.\nAd te clamámus, éxsules fílii Hevæ.\nAd te suspirámus, geméntes et flentes\nin hac lacrimárum valle.\nEia, ergo, advocáta nostra,\nillos tuos misericórdes óculos ad nos convérte.\nEt Jesum, benedíctum fructum ventris tui,\nnobis post hoc exsílium osténde.\nO clemens, O pia, O dulcis Virgo María.'
	},
	{
		id: 'memorare',
		title: 'The Memorare',
		when: 'In Need & Marian Feasts',
		category: 'marian',
		art: 'saint-immaculate.jpg',
		artCredit: 'Murillo · Immaculate Conception',
		toddlerNote: 'Running straight to Mama Mary whenever we need help, because she never turns anyone away.',
		en: 'Remember, O most gracious Virgin Mary,\nthat never was it known that anyone who fled to thy protection,\nimplored thy help, or sought thy intercession was left unaided.\n\nInspired by this confidence, I fly unto thee,\nO Virgin of virgins, my Mother.\nTo thee do I come, before thee I stand, sinful and sorrowful.\nO Mother of the Word Incarnate, despise not my petitions,\nbut in thy mercy hear and answer me. Amen.',
		la: 'Memoráre, O piíssima Virgo María,\nnon esse audítum a sæculo, quemquam ad tua curréntem præsídia,\ntua implorántem auxília, tua peténtem suffrágia, esse derelíctum.\n\nEgo tali animátus confidéntia, ad te, Virgo Vírginum, Mater, curro;\nad te vénio, coram te gemens peccátor assísto.\nNoli, Mater Verbi, verba mea despícere,\nsed audi propítia et exáudi. Amen.'
	},
	{
		id: 'sub-tuum',
		title: 'Sub Tuum Praesidium',
		when: 'Oldest Marian Prayer',
		category: 'marian',
		art: 'glorious-4-assumption.jpg',
		artCredit: 'Titian · Assumption of the Virgin',
		toddlerNote: 'The very oldest prayer to Mary ever found — Christians prayed it almost 1,800 years ago!',
		en: 'We fly to thy patronage, O holy Mother of God;\ndespise not our petitions in our necessities,\nbut deliver us always from all dangers,\nO glorious and blessed Virgin. Amen.',
		la: 'Sub tuum præsídium confúgimus, sancta Dei Génitrix;\nnostras deprecatiónes ne despícias in necessitátibus,\nsed a perículis cunctis líbera nos semper,\nVirgo gloriósa et benedícta. Amen.'
	},
	{
		id: 'alma-redemptoris',
		title: 'Alma Redemptoris Mater',
		when: 'Advent & Christmastide',
		category: 'marian',
		art: 'joyful-4-presentation.jpg',
		artCredit: 'Fra Angelico · Presentation in the Temple',
		toddlerNote: 'The gentle song the Church sings to Mary every evening from Advent until Candlemas.',
		en: 'Loving Mother of the Redeemer, gate of heaven, star of the sea,\nassist thy people who have fallen yet strive to rise again.\nTo the wonderment of nature thou borest thy Creator,\nyet remainedst a virgin after as before,\nthou who receivedst Gabriel’s joyful greeting,\nhave pity on us poor sinners. Amen.',
		la: 'Alma Redemptóris Mater, quæ pérvia cæli porta manes,\net stella maris, succúrre cadénti súrgere qui curat pópulo:\ntu quæ genuísti, natúra miránte, tuum sanctum Genitórem:\nVirgo prius ac postérius, Gabriélis ab ore sumens illud Ave,\npeccatórum miserére. Amen.'
	},
	{
		id: 'st-michael',
		title: 'Saint Michael',
		when: 'Protection',
		category: 'devotions',
		art: 'saint-michael.jpg',
		artCredit: 'Guido Reni · Archangel Michael',
		toddlerNote: 'Asking God’s brave captain of the angels to watch over our home.',
		en: AFTER_ROSARY.stMichael.en,
		la: AFTER_ROSARY.stMichael.la
	},
	{
		id: 'st-joseph',
		title: 'Prayer to Saint Joseph',
		when: 'Wednesdays & Family',
		category: 'devotions',
		art: 'saint-joseph.jpg',
		artCredit: 'Guido Reni · Saint Joseph',
		toddlerNote: 'Asking St. Joseph, who took care of Jesus and Mary, to watch over our family too.',
		en: AFTER_ROSARY.stJoseph.map((p) => p.en).join('\n\n'),
		la: AFTER_ROSARY.stJoseph.map((p) => p.la).join('\n\n')
	},
	{
		id: 'come-holy-ghost',
		title: 'Come, Holy Ghost',
		when: 'Before Study & Work',
		category: 'devotions',
		art: 'glorious-3-pentecost.jpg',
		artCredit: 'El Greco · Pentecost',
		toddlerNote: 'Asking the Holy Ghost to make our minds bright and our hearts kind.',
		en: 'V. Come, Holy Ghost, fill the hearts of Thy faithful,\nand kindle in them the fire of Thy love.\n\nV. Send forth Thy Spirit and they shall be created.\nR. And Thou shalt renew the face of the earth.\n\nLet us pray.\nO God, who didst instruct the hearts of the faithful by the light of the Holy Ghost,\ngrant us in the same Spirit to be truly wise and ever to rejoice in His consolation.\nThrough Christ our Lord. Amen.',
		la: 'V. Veni, Sancte Spíritus, reple tuórum corda fidélium,\net tui amóris in eis ignem accénde.\n\nV. Emítte Spíritum tuum et creabúntur.\nR. Et renovábis fáciem terræ.\n\nOrémus.\nDeus, qui corda fidélium Sancti Spíritus illustratióne docuísti:\nda nobis in eódem Spíritu recta sápere, et de ejus semper consolatióne gaudére.\nPer Christum Dóminum nostrum. Amen.'
	},
	{
		id: 'anima-christi',
		title: 'Anima Christi',
		when: 'After Holy Communion',
		category: 'eucharistic',
		art: 'sorrowful-5-crucifixion.jpg',
		artCredit: 'Diego Velázquez · Christ Crucified',
		toddlerNote: 'A quiet, loving prayer to say right after Jesus comes into our hearts at Mass.',
		en: 'Soul of Christ, sanctify me.\nBody of Christ, save me.\nBlood of Christ, inebriate me.\nWater from the side of Christ, wash me.\nPassion of Christ, strengthen me.\nO good Jesus, hear me.\nWithin Thy wounds hide me.\nSuffer me not to be separated from Thee.\nFrom the malignant enemy defend me.\nIn the hour of my death call me,\nand bid me come unto Thee,\nthat with Thy saints I may praise Thee\nfor ever and ever. Amen.',
		la: 'Ánima Christi, sanctífica me.\nCorpus Christi, salva me.\nSanguis Christi, inébria me.\nAqua láteris Christi, lava me.\nPássio Christi, confórta me.\nO bone Jesu, exáudi me.\nIntra tua vúlnera abscónde me.\nNe permíttas me separári a te.\nAb hoste malígno defénde me.\nIn hora mortis meæ voca me,\net jube me veníre ad te,\nut cum Sanctis tuis laudem te\nin sæcula sæculórum. Amen.'
	},
	{
		id: 'spiritual-communion',
		title: 'Spiritual Communion',
		when: 'When Away from Mass',
		category: 'eucharistic',
		art: 'jesse-passover.jpg',
		artCredit: 'James Tissot · The Passover Meal',
		toddlerNote: 'Inviting Jesus into our heart spiritually whenever we cannot receive Him at Mass.',
		en: 'My Jesus, I believe that Thou art present in the Most Holy Sacrament.\nI love Thee above all things, and I desire to receive Thee into my soul.\nSince I cannot now receive Thee sacramentally,\ncome at least spiritually into my heart.\nI embrace Thee as if Thou wert already there,\nand unite myself wholly to Thee.\nNever permit me to be separated from Thee. Amen.',
		la: 'Mi Jesu, credo te præséntem esse in Sanctíssimo Sacraménto.\nSuper ómnia te díligo, et te in ánimam meam recípere desídero.\nQuóniam vero nunc sacramentalíter te súmere non possum,\nveni saltem spirituáliter in cor meum.\nTamquam jam præséntem te ampléctor,\ntotúmque me tibi únio.\nNumquam permíttas me a te separári. Amen.'
	},
	{
		id: 'act-of-contrition',
		title: 'Act of Contrition',
		when: 'Night & Before Confession',
		category: 'daily',
		art: 'sorrowful-1-agony.jpg',
		artCredit: 'Giovanni Bellini · Agony in the Garden',
		toddlerNote: 'Telling God we are truly sorry when we make a mistake, and asking Him to help us do better.',
		en: 'O my God, I am heartily sorry for having offended Thee,\nand I detest all my sins because of Thy just punishments,\nbut most of all because they offend Thee, my God,\nwho art all-good and deserving of all my love.\nI firmly resolve, with the help of Thy grace,\nto sin no more and to avoid the near occasions of sin. Amen.',
		la: 'Deus meus, ex toto corde meo pænitet me ómnium meórum peccatórum,\neáque detéstor, quia peccándo non solum pœnas a te juste statútas proméritus sum,\nsed præsértim quia offéndi te, summum bonum,\nac dignum qui super ómnia diligáris.\nÍdeo fírmiter propóno, adjuvánte grátia tua,\nde cétero me non peccatúrum peccandíque occasiónes próximas fugitúrum. Amen.'
	},
	{
		id: 'acts-of-virtues',
		title: 'Faith, Hope & Charity',
		when: 'Morning & Evening',
		category: 'daily',
		art: 'joyful-2-visitation.jpg',
		artCredit: 'Domenico Ghirlandaio · The Visitation',
		toddlerNote: 'Telling God three big things: we believe in Him, we trust Him, and we love Him!',
		en: 'Act of Faith:\nO my God, I firmly believe that Thou art one God in three Divine Persons, Father, Son, and Holy Ghost. I believe that Thy Divine Son became man and died for our sins, and that He will come to judge the living and the dead.\n\nAct of Hope:\nO my God, relying on Thy infinite goodness and promises, I hope to obtain pardon of my sins, the help of Thy grace, and life everlasting, through the merits of Jesus Christ, my Lord and Redeemer.\n\nAct of Charity:\nO my God, I love Thee above all things, with my whole heart and soul, because Thou art all-good and worthy of all my love. I love my neighbor as myself for the love of Thee. Amen.',
		la: 'Actus Fídei:\nDómine Deus, firma fide credo et confíteor ómnia et síngula quæ sancta Ecclésia Cathólica propónit, quia tu, Deus, ea ómnia revelásti, qui es ætérna véritas et sapiéntia quæ nec fállere nec falli potest.\n\nActus Spei:\nDómine Deus, spero per grátiam tuam remissiónem ómnium peccatórum, et post hanc vitam ætérnam felicitátem me esse consecutúrum: quia tu promisísti, qui es infiníte potens, fidélis, benígnus, et miséricors.\n\nActus Caritátis:\nDómine Deus, amo te super ómnia et próximum meum propter te, quia tu es summum, infinítum, et perfectíssimum bonum, omni dilectióne dignum. Amen.'
	},
	{
		id: 'eternal-rest',
		title: 'Eternal Rest',
		when: 'For the Faithful Departed',
		category: 'devotions',
		art: 'station-14.jpg',
		artCredit: 'Giandomenico Tiepolo · Entombment of Christ',
		toddlerNote: 'Praying for our grandparents, friends, and all the souls waiting to see Jesus in Heaven.',
		en: 'V. Eternal rest grant unto them, O Lord.\nR. And let perpetual light shine upon them.\n\nV. May they rest in peace.\nR. Amen.\n\nMay their souls and the souls of all the faithful departed,\nthrough the mercy of God, rest in peace. Amen.',
		la: 'V. Réquiem ætérnam dona eis, Dómine.\nR. Et lux perpétua lúceat eis.\n\nV. Requiéscant in pace.\nR. Amen.\n\nFidélium ánimæ per misericórdiam Dei requiéscant in pace. Amen.'
	},
	{
		id: 'bedtime',
		title: 'Night Prayer',
		when: 'Bedtime',
		category: 'daily',
		art: 'joyful-3-nativity.jpg',
		artCredit: 'Gerard van Honthorst · Adoration of the Shepherds',
		toddlerNote: 'A soft, peaceful prayer as we tuck into bed.',
		en: 'Into Thy hands, O Lord, I commend my spirit.\nKeep us, O Lord, as the apple of Thine eye;\nprotect us under the shadow of Thy wings.\n\nJesus, Mary, and Joseph, I give you my heart and my soul.\nAmen.',
		la: 'In manus tuas, Dómine,\ncomméndo spíritum meum.\nCustódi nos, Dómine, ut pupíllam óculi;\nsub umbra alárum tuárum prótege nos.\n\nJesu, María, Joseph, vobis cor et ánimam meam dono.\nAmen.'
	}
];

/** In Eastertide the Regina Caeli is said instead of the Angelus. The words are shared with the prayers after the Rosary. */
export const REGINA_CAELI: FamilyPrayer = {
	id: 'angelus',
	title: 'Regina Caeli',
	when: 'Morning · Noon · Evening',
	category: 'marian',
	seasonNote: 'Said instead of the Angelus from Easter until Trinity Sunday',
	art: 'glorious-1-resurrection.jpg',
	artCredit: 'Carl Bloch · The Resurrection',
	toddlerNote: 'In Eastertide we sing “Alleluia!” with Mary, because her Son is risen!',
	en: asText(AFTER_ROSARY.reginaCaeli, 'en'),
	la: asText(AFTER_ROSARY.reginaCaeli, 'la')
};

const EASTERTIDE = new Set(['paschatis', 'ascensionis', 'pentecostes']);

/** Eastertide, when the Regina Caeli is said in place of the Angelus. */
export const isEastertide = (seasonCode: string) => EASTERTIDE.has(seasonCode);

/** The family prayers for a liturgical season: the Regina Caeli replaces the Angelus in Eastertide. */
export function prayersForSeason(seasonCode: string): FamilyPrayer[] {
	if (!isEastertide(seasonCode)) return FAMILY_PRAYERS;
	return FAMILY_PRAYERS.map((p) => (p.id === 'angelus' ? REGINA_CAELI : p));
}
