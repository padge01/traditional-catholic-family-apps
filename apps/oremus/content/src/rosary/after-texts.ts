/**
 * The prayers said after the Rosary, in the order of the chapel card. English and Latin, line for line; the Irish of
 * each line is found by its English in ../irish-texts.ts.
 */
/*
 * Latin wording checked against: Liber Usualis 1961, pp. 1857–59, 1877–82 (litanies of Loreto, the Sacred
 * Heart and St Joseph, with accents); Enchiridion Indulgentiarum 1952, nn. 245, 319, 331, 447, 462, 476;
 * Acta Apostolicæ Sedis 1 (1909) 290–92 (St Joseph) and 52 (1960) 412–13 (Precious Blood);
 * Acta Sanctæ Sedis 22 (1889) 117–18 (Ad te, beate Joseph); the Roman Breviary (closing versicles).
 * Spelling follows the app: j in Jesus and ejus, æ and œ, an acute on the stressed syllable of longer words.
 */
import { irishItem, irishLine, type IrishKey } from '../irish-prayers.ts';

export interface Bi { en: string; la: string; ga: string }
type EnLa = Omit<Bi, 'ga'>;
/** One row of a litany. `resp` is given only on rows where the answer is printed. */
export interface LitanyRow { call: Bi; resp?: Bi }
export interface Litany {
	id: 'st-joseph' | 'our-lady' | 'sacred-heart' | 'precious-blood';
	/** Where its Irish is, in ../irish-texts.ts. */
	irish: IrishKey;
	title: Bi;
	/** Months it is said in (1 = January): March St Joseph; May and October Our Lady; June Sacred Heart; July Precious Blood. */
	months: number[];
	/** The answer to every invocation. */
	resp: Bi;
	/** The invocations, without the answer, each ending in a comma. */
	calls: Bi[];
	versicle: { v: Bi; r: Bi };
	/** The closing prayer, without "Let us pray." */
	collect: Bi;
}

/** The Irish beside an English and Latin pair, from one prayer in ../irish-texts.ts. */
const irish = (key: IrishKey) => (b: EnLa): Bi => ({ ...b, ga: irishLine(key, b.en) });
/** English and Latin side by side, so each pair can be checked at a glance; the Irish joins them from `key`. */
const pairs = (key: IrishKey, rows: [en: string, la: string][], enStart = '', laStart = ''): Bi[] =>
	rows.map(([en, la]) => irish(key)({ en: enStart + en, la: laStart + la }));
/** A litany's name in the three languages. */
const titled = (key: IrishKey, en: string, la: string): Bi => ({ en, la, ga: irishItem(key).title });

/** How every litany opens: Lord, have mercy … Holy Trinity, one God. */
export const LITANY_OPENING: LitanyRow[] = ([
	{ call: { en: 'Lord, have mercy on us.', la: 'Kýrie, eléison.' }, resp: { en: 'Christ, have mercy on us.', la: 'Christe, eléison.' } },
	{ call: { en: 'Lord, have mercy on us.', la: 'Kýrie, eléison.' } },
	{ call: { en: 'Christ, hear us.', la: 'Christe, audi nos.' }, resp: { en: 'Christ, graciously hear us.', la: 'Christe, exáudi nos.' } },
	{ call: { en: 'God the Father of heaven,', la: 'Pater de cælis, Deus,' }, resp: { en: 'have mercy on us.', la: 'miserére nobis.' } },
	{ call: { en: 'God the Son, Redeemer of the world,', la: 'Fili, Redémptor mundi, Deus,' } },
	{ call: { en: 'God the Holy Ghost,', la: 'Spíritus Sancte, Deus,' } },
	{ call: { en: 'Holy Trinity, one God,', la: 'Sancta Trínitas, unus Deus,' } }
] satisfies { call: EnLa; resp?: EnLa }[]).map(({ call, resp }) => {
	const ga = irish('how-every-litany-opens');
	return { call: ga(call), ...(resp && { resp: ga(resp) }) };
});

export const LAMB_OF_GOD: { call: Bi; resps: Bi[] } = {
	call: irish('lamb-of-god-end-of-every-litany')({ en: 'Lamb of God, who takest away the sins of the world,', la: 'Agnus Dei, qui tollis peccáta mundi,' }),
	resps: pairs('lamb-of-god-end-of-every-litany', [
		['spare us, O Lord.', 'parce nobis, Dómine.'],
		['graciously hear us, O Lord.', 'exáudi nos, Dómine.'],
		['have mercy on us.', 'miserére nobis.']
	])
};

export const LITANIES: Litany[] = [
	{
		// The 1909 form of St Pius X: Holy Mary, then 25 invocations of St Joseph (without the seven added in 2021).
		id: 'st-joseph',
		irish: 'litany-of-st-joseph',
		title: titled('litany-of-st-joseph', 'Litany of St Joseph', 'Litaníæ Sancti Joseph'),
		months: [3],
		resp: irish('litany-of-st-joseph')({ en: 'pray for us.', la: 'ora pro nobis.' }),
		calls: pairs('litany-of-st-joseph', [
			['Holy Mary,', 'Sancta María,'],
			['Saint Joseph,', 'Sancte Joseph,'],
			['Renowned offspring of David,', 'Proles David ínclyta,'],
			['Light of Patriarchs,', 'Lumen Patriarchárum,'],
			['Spouse of the Mother of God,', 'Dei Genitrícis sponse,'],
			['Chaste guardian of the Virgin,', 'Custos pudíce Vírginis,'],
			['Foster father of the Son of God,', 'Fílii Dei nutrície,'],
			['Diligent protector of Christ,', 'Christi defénsor sédule,'],
			['Head of the Holy Family,', 'Almæ Famíliæ præses,'],
			['Joseph most just,', 'Joseph justíssime,'],
			['Joseph most chaste,', 'Joseph castíssime,'],
			['Joseph most prudent,', 'Joseph prudentíssime,'],
			['Joseph most strong,', 'Joseph fortíssime,'],
			['Joseph most obedient,', 'Joseph obedientíssime,'],
			['Joseph most faithful,', 'Joseph fidelíssime,'],
			['Mirror of patience,', 'Spéculum patiéntiæ,'],
			['Lover of poverty,', 'Amátor paupertátis,'],
			['Model of artisans,', 'Exémplar opíficum,'],
			['Glory of home life,', 'Domésticæ vitæ decus,'],
			['Guardian of virgins,', 'Custos vírginum,'],
			['Pillar of families,', 'Familiárum cólumen,'],
			['Solace of the wretched,', 'Solátium miserórum,'],
			['Hope of the sick,', 'Spes ægrotántium,'],
			['Patron of the dying,', 'Patróne moriéntium,'],
			['Terror of demons,', 'Terror dæmonum,'],
			['Protector of Holy Church,', 'Protéctor sanctæ Ecclésiæ,']
		]),
		versicle: {
			v: irish('litany-of-st-joseph')({ en: 'He made him the lord of his household.', la: 'Constítuit eum dóminum domus suæ.' }),
			r: irish('litany-of-st-joseph')({ en: 'And prince over all his possessions.', la: 'Et príncipem omnis possessiónis suæ.' })
		},
		collect: irish('litany-of-st-joseph')({
			en: 'O God, in Thy ineffable providence Thou wert pleased to choose Blessed Joseph to be the spouse of Thy most holy Mother; grant, we beg Thee, that we may be worthy to have him for our intercessor in heaven whom on earth we venerate as our Protector: Thou who livest and reignest forever and ever. Amen.',
			la: 'Deus, qui ineffábili providéntia beátum Joseph sanctíssimæ Genitrícis tuæ sponsum elígere dignátus es: præsta, quæsumus; ut quem protectórem venerámur in terris, intercessórem habére mereámur in cælis: Qui vivis et regnas in sæcula sæculórum. Amen.'
		})
	},
	{
		// The Litany of Loreto as it stood before 1980: 49 invocations, ending "Queen of peace".
		id: 'our-lady',
		irish: 'litany-of-our-lady',
		title: titled('litany-of-our-lady', 'Litany of Our Lady', 'Litaníæ Lauretánæ'),
		months: [5, 10],
		resp: irish('litany-of-our-lady')({ en: 'pray for us.', la: 'ora pro nobis.' }),
		calls: pairs('litany-of-our-lady', [
			['Holy Mary,', 'Sancta María,'],
			['Holy Mother of God,', 'Sancta Dei Génitrix,'],
			['Holy Virgin of virgins,', 'Sancta Virgo vírginum,'],
			['Mother of Christ,', 'Mater Christi,'],
			['Mother of divine grace,', 'Mater divínæ grátiæ,'],
			['Mother most pure,', 'Mater puríssima,'],
			['Mother most chaste,', 'Mater castíssima,'],
			['Mother inviolate,', 'Mater invioláta,'],
			['Mother undefiled,', 'Mater intemeráta,'],
			['Mother most amiable,', 'Mater amábilis,'],
			['Mother most admirable,', 'Mater admirábilis,'],
			['Mother of good counsel,', 'Mater boni consílii,'],
			['Mother of our Creator,', 'Mater Creatóris,'],
			['Mother of our Saviour,', 'Mater Salvatóris,'],
			['Virgin most prudent,', 'Virgo prudentíssima,'],
			['Virgin most venerable,', 'Virgo veneránda,'],
			['Virgin most renowned,', 'Virgo prædicánda,'],
			['Virgin most powerful,', 'Virgo potens,'],
			['Virgin most merciful,', 'Virgo clemens,'],
			['Virgin most faithful,', 'Virgo fidélis,'],
			['Mirror of justice,', 'Spéculum justítiæ,'],
			['Seat of wisdom,', 'Sedes sapiéntiæ,'],
			['Cause of our joy,', 'Causa nostræ lætítiæ,'],
			['Spiritual vessel,', 'Vas spirituále,'],
			['Vessel of honour,', 'Vas honorábile,'],
			['Singular vessel of devotion,', 'Vas insígne devotiónis,'],
			['Mystical rose,', 'Rosa mýstica,'],
			['Tower of David,', 'Turris Davídica,'],
			['Tower of ivory,', 'Turris ebúrnea,'],
			['House of gold,', 'Domus áurea,'],
			['Ark of the covenant,', 'Fœderis arca,'],
			['Gate of heaven,', 'Jánua cæli,'],
			['Morning star,', 'Stella matutína,'],
			['Health of the sick,', 'Salus infirmórum,'],
			['Refuge of sinners,', 'Refúgium peccatórum,'],
			['Comforter of the afflicted,', 'Consolátrix afflictórum,'],
			['Help of Christians,', 'Auxílium Christianórum,'],
			['Queen of Angels,', 'Regína Angelórum,'],
			['Queen of Patriarchs,', 'Regína Patriarchárum,'],
			['Queen of Prophets,', 'Regína Prophetárum,'],
			['Queen of Apostles,', 'Regína Apostolórum,'],
			['Queen of Martyrs,', 'Regína Mártyrum,'],
			['Queen of Confessors,', 'Regína Confessórum,'],
			['Queen of Virgins,', 'Regína Vírginum,'],
			['Queen of all Saints,', 'Regína Sanctórum ómnium,'],
			['Queen conceived without original sin,', 'Regína sine labe origináli concépta,'],
			['Queen assumed into heaven,', 'Regína in cælum assúmpta,'],
			['Queen of the most holy Rosary,', 'Regína sacratíssimi Rosárii,'],
			['Queen of peace,', 'Regína pacis,']
		]),
		versicle: {
			v: irish('litany-of-our-lady')({ en: 'Pray for us, O holy Mother of God.', la: 'Ora pro nobis, sancta Dei Génitrix.' }),
			r: irish('litany-of-our-lady')({ en: 'That we may be made worthy of the promises of Christ.', la: 'Ut digni efficiámur promissiónibus Christi.' })
		},
		collect: irish('litany-of-our-lady')({
			en: 'Grant, we beseech Thee, O Lord God, that we Thy servants may enjoy perpetual health of mind and body, and by the glorious intercession of blessed Mary, ever Virgin, be delivered from present sorrow and enjoy eternal gladness. Through Christ our Lord. Amen.',
			la: 'Concéde nos fámulos tuos, quæsumus, Dómine Deus, perpétua mentis et córporis sanitáte gaudére: et gloriósa beátæ Maríæ semper Vírginis intercessióne, a præsénti liberári tristítia, et ætérna pérfrui lætítia. Per Christum Dóminum nostrum. Amen.'
		})
	},
	{
		id: 'sacred-heart',
		irish: 'litany-of-the-sacred-heart',
		title: titled('litany-of-the-sacred-heart', 'Litany of the Sacred Heart', 'Litaníæ de sacratíssimo Corde Jesu'),
		months: [6],
		resp: irish('litany-of-the-sacred-heart')({ en: 'have mercy on us.', la: 'miserére nobis.' }),
		calls: pairs(
			'litany-of-the-sacred-heart',
			[
				['Son of the Eternal Father,', 'Fílii Patris ætérni,'],
				['formed by the Holy Ghost in the womb of the Virgin Mother,', 'in sinu Vírginis Matris a Spíritu Sancto formátum,'],
				['substantially united to the Word of God,', 'Verbo Dei substantiáliter unítum,'],
				['of infinite majesty,', 'majestátis infinítæ,'],
				['sacred temple of God,', 'templum Dei sanctum,'],
				['tabernacle of the Most High,', 'tabernáculum Altíssimi,'],
				['house of God and gate of heaven,', 'domus Dei et porta cæli,'],
				['burning furnace of charity,', 'fornax ardens caritátis,'],
				['abode of justice and love,', 'justítiæ et amóris receptáculum,'],
				['full of goodness and love,', 'bonitáte et amóre plenum,'],
				['abyss of all virtues,', 'virtútum ómnium abýssus,'],
				['most worthy of all praise,', 'omni laude digníssimum,'],
				['king and centre of all hearts,', 'rex et centrum ómnium córdium,'],
				['in whom are all the treasures of wisdom and knowledge,', 'in quo sunt omnes thesáuri sapiéntiæ et sciéntiæ,'],
				['in whom dwells the fullness of divinity,', 'in quo hábitat omnis plenitúdo divinitátis,'],
				['in whom the Father was well pleased,', 'in quo Pater sibi bene complácuit,'],
				['of whose fullness we have all received,', 'de cujus plenitúdine omnes nos accépimus,'],
				['desire of the everlasting hills,', 'desidérium cóllium æternórum,'],
				['patient and most merciful,', 'pátiens et multæ misericórdiæ,'],
				['enriching all who invoke Thee,', 'dives in omnes qui ínvocant te,'],
				['fountain of life and holiness,', 'fons vitæ et sanctitátis,'],
				['propitiation for our sins,', 'propitiátio pro peccátis nostris,'],
				['loaded down with opprobrium,', 'saturátum oppróbriis,'],
				['bruised for our offences,', 'attrítum propter scélera nostra,'],
				['obedient unto death,', 'usque ad mortem obédiens factum,'],
				['pierced with a lance,', 'láncea perforátum,'],
				['source of all consolation,', 'fons totíus consolatiónis,'],
				['our life and resurrection,', 'vita et resurréctio nostra,'],
				['our peace and reconciliation,', 'pax et reconciliátio nostra,'],
				['victim for our sins,', 'víctima peccatórum,'],
				['salvation of those who trust in Thee,', 'salus in te sperántium,'],
				['hope of those who die in Thee,', 'spes in te moriéntium,'],
				['delight of all the Saints,', 'delíciæ Sanctórum ómnium,']
			],
			'Heart of Jesus, ',
			'Cor Jesu, '
		),
		versicle: {
			v: irish('litany-of-the-sacred-heart')({ en: 'Jesus, meek and humble of heart.', la: 'Jesu, mitis et húmilis Corde.' }),
			r: irish('litany-of-the-sacred-heart')({ en: 'Make our hearts like unto Thine.', la: 'Fac cor nostrum secúndum Cor tuum.' })
		},
		collect: irish('litany-of-the-sacred-heart')({
			en: 'Almighty and eternal God, look upon the Heart of Thy most beloved Son, and upon the praises and satisfaction which He offers Thee in the name of sinners; and to those who implore Thy mercy, in Thy great goodness, grant forgiveness in the name of the same Jesus Christ, Thy Son, who liveth and reigneth with Thee, world without end. Amen.',
			la: 'Omnípotens sempitérne Deus, réspice in Cor dilectíssimi Fílii tui, et in laudes et satisfactiónes, quas in nómine peccatórum tibi persólvit, iísque misericórdiam tuam peténtibus, tu véniam concéde placátus, in nómine ejúsdem Fílii tui Jesu Christi: Qui tecum vivit et regnat in sæcula sæculórum. Amen.'
		})
	},
	{
		// The 1960 form approved by John XXIII: 24 invocations.
		id: 'precious-blood',
		irish: 'litany-of-the-most-precious-blood',
		title: titled('litany-of-the-most-precious-blood', 'Litany of the Most Precious Blood', 'Litaníæ pretiosíssimi Sánguinis Dómini nostri Jesu Christi'),
		months: [7],
		resp: irish('litany-of-the-most-precious-blood')({ en: 'save us.', la: 'salva nos.' }),
		calls: pairs(
			'litany-of-the-most-precious-blood',
			[
				['only-begotten Son of the Eternal Father,', 'Unigéniti Patris ætérni,'],
				['Incarnate Word of God,', 'Verbi Dei incarnáti,'],
				['of the New and Eternal Testament,', 'Novi et ætérni Testaménti,'],
				['falling upon the earth in the Agony,', 'in agonía decúrrens in terram,'],
				['shed profusely in the Scourging,', 'in flagellatióne prófluens,'],
				['flowing forth in the Crowning with Thorns,', 'in coronatióne spinárum emánans,'],
				['poured out on the Cross,', 'in Cruce effúsus,'],
				['price of our salvation,', 'prétium nostræ salútis,'],
				['without which there is no forgiveness,', 'sine quo non fit remíssio,'],
				['Eucharistic drink and refreshment of souls,', 'in Eucharístia potus et lavácrum animárum,'],
				['stream of mercy,', 'flumen misericórdiæ,'],
				['victor over demons,', 'victor dæmonum,'],
				['courage of Martyrs,', 'fortitúdo mártyrum,'],
				['strength of Confessors,', 'virtus confessórum,'],
				['bringing forth Virgins,', 'gérminans vírgines,'],
				['help of those in peril,', 'robur periclitántium,'],
				['relief of the burdened,', 'levámen laborántium,'],
				['solace in sorrow,', 'in fletu solátium,'],
				['hope of the penitent,', 'spes pœniténtium,'],
				['consolation of the dying,', 'solámen moriéntium,'],
				['peace and tenderness of hearts,', 'pax et dulcédo córdium,'],
				['pledge of eternal life,', 'pignus vitæ ætérnæ,'],
				['freeing souls from purgatory,', 'ánimas líberans de lacu Purgatórii,'],
				['most worthy of all glory and honour,', 'omni glória et honóre digníssimus,']
			],
			'Blood of Christ, ',
			'Sanguis Christi, '
		),
		versicle: {
			v: irish('litany-of-the-most-precious-blood')({ en: 'Thou hast redeemed us, O Lord, in Thy Blood.', la: 'Redemísti nos, Dómine, in sánguine tuo.' }),
			r: irish('litany-of-the-most-precious-blood')({ en: 'And made us, for our God, a kingdom.', la: 'Et fecísti nos Deo nostro regnum.' })
		},
		collect: irish('litany-of-the-most-precious-blood')({
			en: 'Almighty and eternal God, Thou hast appointed Thine only-begotten Son the Redeemer of the world, and willed to be appeased by His Blood. Grant, we beg of Thee, that we may worthily adore this price of our salvation, and through its power be safeguarded from the evils of the present life, so that we may rejoice in its fruits forever in heaven. Through the same Christ our Lord. Amen.',
			la: 'Omnípotens sempitérne Deus, qui unigénitum Fílium tuum mundi Redemptórem constituísti, ac ejus sánguine placári voluísti: concéde, quæsumus, salútis nostræ prétium ita venerári, atque a præséntis vitæ malis ejus virtúte deféndi in terris, ut fructu perpétuo lætémur in cælis. Per eúndem Christum Dóminum nostrum. Amen.'
		})
	}
];

/** A line said by the leader (V), by all in answer (R), or by everyone together (all). `gap` starts a new group. */
export interface PrayerLine { role: 'V' | 'R' | 'all'; text: Bi; gap?: boolean }
type EnLaLine = Omit<PrayerLine, 'text'> & { text: EnLa };
/** Lines said in turn, with the Irish of each from `key`. */
const said = (key: IrishKey, rows: EnLaLine[]): PrayerLine[] => rows.map((l) => ({ ...l, text: irish(key)(l.text) }));
/** A versicle, its answer and the prayer that follows, with the Irish of each from `key`. */
const versicleAndCollect = (key: IrishKey, { versicle: { v, r }, collect }: { versicle: { v: EnLa; r: EnLa }; collect: EnLa }) => ({
	versicle: { v: irish(key)(v), r: irish(key)(r) },
	collect: irish(key)(collect)
});

const HAIL_MARY: EnLaLine = { role: 'all', text: { en: 'Hail Mary…', la: 'Ave María…' } };

export const AFTER_ROSARY = {
	stMichael: irish('st-michael-the-archangel')({
		en: 'Saint Michael the Archangel, defend us in battle. Be our protection against the wickedness and snares of the devil. May God rebuke him, we humbly pray, and do thou, O Prince of the heavenly host, by the power of God, thrust into hell Satan and all the evil spirits who prowl about the world seeking the ruin of souls. Amen.',
		la: 'Sancte Míchael Archángele, defénde nos in prœlio, contra nequítiam et insídias diáboli esto præsídium. Ímperet illi Deus, súpplices deprecámur: tuque, Prínceps milítiæ cæléstis, Sátanam aliósque spíritus malígnos, qui ad perditiónem animárum pervagántur in mundo, divína virtúte in inférnum detrúde. Amen.'
	}),
	stJoseph: [
		{
			en: 'To thee, O blessed Joseph, do we have recourse in our tribulation, and, having implored the help of thy thrice holy Spouse, we confidently invoke thy patronage also. By that charity wherewith thou wast united to the Immaculate Virgin Mother of God, and by that fatherly affection with which thou didst embrace the Child Jesus, we beseech thee and we humbly pray, that thou wouldst look graciously upon the inheritance which Jesus Christ hath purchased with His Blood, and assist us in our needs by thy power and strength.',
			la: 'Ad te, beáte Joseph, in tribulatióne nostra confúgimus, atque, imploráto Sponsæ tuæ sanctíssimæ auxílio, patrocínium quoque tuum fidénter expóscimus. Per eam, quæsumus, quæ te cum immaculáta Vírgine Dei Genitríce conjúnxit, caritátem, perque patérnum, quo Púerum Jesum ampléxus es, amórem, súpplices deprecámur, ut ad hereditátem, quam Jesus Christus acquisívit Sánguine suo, benígnius respícias, ac necessitátibus nostris tua virtúte et ope succúrras.'
		},
		{
			en: 'Most watchful guardian of the Holy Family, protect the chosen people of Jesus Christ; keep far from us, most loving father, all blight of error and corruption; mercifully assist us from heaven, most mighty defender, in this, our conflict against the powers of darkness. And, even as of old thou didst rescue the Child Jesus from the supreme peril of His life, so now defend God’s Holy Church from the snares of the enemy and from all adversity.',
			la: 'Tuére, o Custos providentíssime divínæ Famíliæ, Jesu Christi sóbolem eléctam; próhibe a nobis, amantíssime Pater, omnem errórum ac corruptelárum luem; propítius nobis, sospitátor noster fortíssime, in hoc cum potestáte tenebrárum certámine e cælo adésto; et sicut olim Púerum Jesum e summo eripuísti vitæ discrímine, ita nunc Ecclésiam sanctam Dei ab hostílibus insídiis atque ab omni adversitáte defénde.'
		},
		{
			en: 'Keep us one and all under thy continual protection, that we may be supported by thine example and thine assistance; may be enabled to lead a holy life, die a happy death, and come at last to the possession of everlasting happiness in heaven. Amen.',
			la: 'Nosque síngulos perpétuo tege patrocínio, ut ad tui exémplar et ope tua suffúlti, sancte vívere, pie émori, sempiternámque in cælis beatitúdinem ássequi possímus. Amen.'
		}
	].map(irish('prayer-to-st-joseph')),
	// No published Latin was found for this prayer, so the Latin side repeats the English.
	priests: said('o-lord-grant-us-priests', [
		{ role: 'all', text: { en: 'O Lord, grant us priests.', la: 'O Lord, grant us priests.' } },
		{ role: 'all', text: { en: 'O Lord, grant us holy priests.', la: 'O Lord, grant us holy priests.' } },
		{ role: 'all', text: { en: 'O Lord, grant us many holy priests.', la: 'O Lord, grant us many holy priests.' } },
		{ role: 'all', text: { en: 'O Lord, grant us many holy religious vocations.', la: 'O Lord, grant us many holy religious vocations.' } },
		{ role: 'all', text: { en: 'O Lord, grant us many holy Catholic families.', la: 'O Lord, grant us many holy Catholic families.' } },
		{ role: 'all', text: { en: 'St Pius X, pray for us.', la: 'St Pius X, pray for us.' }, gap: true }
	]),
	angelus: {
		lines: said('the-angelus', [
			{ role: 'V', text: { en: 'The Angel of the Lord declared unto Mary.', la: 'Ángelus Dómini nuntiávit Maríæ.' } },
			{ role: 'R', text: { en: 'And she conceived of the Holy Ghost.', la: 'Et concépit de Spíritu Sancto.' } },
			HAIL_MARY,
			{ role: 'V', text: { en: 'Behold the handmaid of the Lord.', la: 'Ecce ancílla Dómini.' }, gap: true },
			{ role: 'R', text: { en: 'Be it done unto me according to thy word.', la: 'Fiat mihi secúndum verbum tuum.' } },
			HAIL_MARY,
			{ role: 'V', text: { en: 'And the Word was made flesh.', la: 'Et Verbum caro factum est.' }, gap: true },
			{ role: 'R', text: { en: 'And dwelt among us.', la: 'Et habitávit in nobis.' } },
			HAIL_MARY
		]),
		...versicleAndCollect('the-angelus', {
			versicle: {
				v: { en: 'Pray for us, O holy Mother of God.', la: 'Ora pro nobis, sancta Dei Génitrix.' },
				r: { en: 'That we may be made worthy of the promises of Christ.', la: 'Ut digni efficiámur promissiónibus Christi.' }
			},
			collect: {
				en: 'Pour forth, we beseech Thee, O Lord, Thy grace into our hearts, that we, to whom the Incarnation of Christ Thy Son was made known by the message of an Angel, may by His Passion and Cross be brought to the glory of His Resurrection. Through the same Christ our Lord. Amen.',
				la: 'Grátiam tuam, quæsumus, Dómine, méntibus nostris infúnde: ut qui, Ángelo nuntiánte, Christi Fílii tui incarnatiónem cognóvimus, per passiónem ejus et crucem ad resurrectiónis glóriam perducámur. Per eúndem Christum Dóminum nostrum. Amen.'
			}
		})
	},
	/** Said instead of the Angelus in Eastertide. */
	reginaCaeli: {
		lines: said('regina-caeli', [
			{ role: 'V', text: { en: 'Queen of Heaven, rejoice, alleluia.', la: 'Regína cæli, lætáre, allelúia.' } },
			{ role: 'R', text: { en: 'For He whom thou didst merit to bear, alleluia,', la: 'Quia quem meruísti portáre, allelúia,' } },
			{ role: 'V', text: { en: 'Hath risen, as He said, alleluia.', la: 'Resurréxit, sicut dixit, allelúia.' } },
			{ role: 'R', text: { en: 'Pray for us to God, alleluia.', la: 'Ora pro nobis Deum, allelúia.' } }
		]),
		...versicleAndCollect('regina-caeli', {
			versicle: {
				v: { en: 'Rejoice and be glad, O Virgin Mary, alleluia.', la: 'Gaude et lætáre, Virgo María, allelúia.' },
				r: { en: 'For the Lord hath risen indeed, alleluia.', la: 'Quia surréxit Dóminus vere, allelúia.' }
			},
			collect: {
				en: 'O God, who by the resurrection of Thy Son, our Lord Jesus Christ, didst vouchsafe to give joy to the world; grant, we beseech Thee, that through His Mother, the Virgin Mary, we may obtain the joys of everlasting life. Through the same Christ our Lord. Amen.',
				la: 'Deus, qui per resurrectiónem Fílii tui, Dómini nostri Jesu Christi, mundum lætificáre dignátus es: præsta, quæsumus; ut per ejus Genitrícem Vírginem Maríam, perpétuæ capiámus gáudia vitæ. Per eúndem Christum Dóminum nostrum. Amen.'
			}
		})
	},
	divineAssistance: said('may-the-divine-assistance', [
		{ role: 'V', text: { en: 'May the divine assistance remain always with us.', la: 'Divínum auxílium máneat semper nobíscum.' } },
		{ role: 'R', text: { en: 'And may the souls of the faithful departed, through the mercy of God, rest in peace. Amen.', la: 'Et fidélium ánimæ per misericórdiam Dei requiéscant in pace. Amen.' } },
		{ role: 'all', text: { en: 'In the name of the Father, and of the Son, and of the Holy Ghost. Amen.', la: 'In nómine Patris, et Fílii, et Spíritus Sancti. Amen.' }, gap: true }
	])
} satisfies Record<string, unknown>;
