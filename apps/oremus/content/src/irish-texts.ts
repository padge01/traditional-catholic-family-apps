/**
 * The Irish (Gaeilge) of every prayer Oremus offers in Irish, line for line beside the English it is said for. The text
 * is the reviewed one: printed Irish where it was found, put into modern standard spelling (spelling only), and our own
 * wording where no printed Irish was found. content/data/irish-sources.md names the source of every prayer.
 *
 * Each row is [English, Irish, from]. `from` says where the Irish line comes from: `book` (an older printed book,
 * respelled), `published` (a current published text), `snippet` (a printed book read only in excerpts), or `mine` (our
 * own wording). The app finds each line by its English, so a change to the English shows here as a missing line.
 */

export type IrishFrom = 'book' | 'published' | 'snippet' | 'mine';

/** The printed book the Irish lines come from: its name as the app credits it, the page to open, and whether it was respelled. */
export interface IrishBook {
	name: string;
	url?: string;
	respelled?: boolean;
}

export interface IrishItem {
	key: string;
	/** The prayer's name in Irish. */
	title: string;
	/** Absent when every line is our own wording. */
	source?: IrishBook;
	rows: readonly (readonly [en: string, ga: string, from: IrishFrom])[];
}

const ORDER_OF_MASS: IrishBook = {
	name: 'the Order of Mass (Missal, 2017)',
	url: 'https://www.cumannnasagart.ie/na-sacraiminti/sacraimint-na-heocairiste/an-eocairist/'
};
const MUIRE: IrishBook = {
	name: 'the bishops’ Muire (2024)',
	url: 'https://www.catholicbishops.ie/wp-content/uploads/2024/09/Muire-Teaglaim-Teacsanna-Gaeilge-don-Urna%EF%BF%BD-agus-don-Mhachnamh-8-9-2024.pdf'
};
const CUMANN: IrishBook = { name: 'Cumann na Sagart', url: 'https://www.cumannnasagart.ie/' };
const VICIPEID: IrishBook = { name: 'Vicipéid, the Irish Wikipedia' };
const CATECHISM: IrishBook = { name: 'Fr Peadar Ua Laoghaire’s catechism (1920)', url: 'https://archive.org/details/teagasgcrosdai00ca', respelled: true };
const PAIDREACHA: IrishBook = {
	name: 'the bishops’ Na Paidreacha Coitianta (1955)',
	url: 'https://archive.org/details/sim_furrow-ie_1955-03_6_3',
	respelled: true
};
const RAPHOE: IrishBook = {
	name: 'the Raphoe diocese’s Paidreacha as Gaeilge',
	url: 'https://www.raphoediocese.ie/pastoral/paidreacha-as-gaeilge/',
	respelled: true
};

export const IRISH_TEXTS = [
	{
		key: 'sign-of-the-cross-rosary',
		title: 'Comhartha na Croise',
		source: ORDER_OF_MASS,
		rows: [
			['In the name of the Father, and of the Son, and of the Holy Ghost. Amen.', 'In ainm an Athar agus an Mhic agus an Spioraid Naoimh. Amen.', 'published'],
		]
	},
	{
		key: 'apostles-creed-rosary',
		title: 'Cré na nAspal',
		source: ORDER_OF_MASS,
		rows: [
			['I believe in God, the Father Almighty, Creator of heaven and earth,', 'Creidim i nDia, an tAthair uilechumhachtach, Cruthaitheoir neimhe agus talún,', 'published'],
			['and in Jesus Christ, His only Son, our Lord,', 'agus in Íosa Críost, a Aon-Mhacsan, ár dTiarna,', 'published'],
			['who was conceived by the Holy Ghost, born of the Virgin Mary,', 'a gabhadh ón Spiorad Naomh, a rugadh ó Mhuire Ógh,', 'published'],
			['suffered under Pontius Pilate, was crucified, died and was buried.', 'a d’fhulaing páis faoi Phointias Píoláit, a céasadh ar an gcros, a fuair bás agus a adhlacadh,', 'published'],
			['He descended into hell; the third day He rose again from the dead;', 'a chuaigh síos go hifreann, a d’éirigh an treas lá ó mhairbh,', 'published'],
			['He ascended into heaven, and sitteth at the right hand of God the Father Almighty;', 'a chuaigh suas ar neamh, atá ina shuí ar dheis Dé an tAthair uilechumhachtach;', 'published'],
			['from thence He shall come to judge the living and the dead.', 'as sin tiocfaidh sé chun breithiúnas a thabhairt ar bheo agus ar mhairbh.', 'published'],
			['I believe in the Holy Ghost, the holy Catholic Church,', 'Creidim sa Spiorad Naomh, sa Naomh-Eaglais Chaitliceach,', 'published'],
			['the communion of saints, the forgiveness of sins,', 'i gcomaoin na naomh, i maithiúnas na bpeacaí,', 'published'],
			['the resurrection of the body, and life everlasting. Amen.', 'in aiséirí na colainne, agus sa bheatha shíoraí. Amen.', 'published'],
		]
	},
	{
		key: 'our-father-rosary',
		title: 'Ár nAthair',
		source: ORDER_OF_MASS,
		rows: [
			['Our Father, who art in heaven, hallowed be Thy name;', 'Ár nAthair atá ar neamh, go naofar d’ainm,', 'published'],
			['Thy kingdom come; Thy will be done on earth as it is in heaven.', 'go dtaga do ríocht, go ndéantar do thoil ar an talamh, mar a dhéantar ar neamh.', 'published'],
			['Give us this day our daily bread;', 'Ár n-arán laethúil tabhair dúinn inniu,', 'published'],
			['and forgive us our trespasses as we forgive those who trespass against us;', 'agus maith dúinn ár bhfiacha, mar a mhaithimidne dár bhféichiúna féin,', 'published'],
			['and lead us not into temptation, but deliver us from evil. Amen.', 'agus ná lig sinn i gcathú, ach saor sinn ó olc. Amen.', 'published'],
		]
	},
	{
		key: 'hail-mary-rosary',
		title: '’Sé do bheatha, a Mhuire',
		source: MUIRE,
		rows: [
			['Hail Mary, full of grace, the Lord is with thee;', '’Sé do bheatha, a Mhuire, atá lán de ghrásta. Tá an Tiarna leat.', 'published'],
			['blessed art thou among women, and blessed is the fruit of thy womb, Jesus.', 'Is beannaithe thú idir mhná, agus is beannaithe toradh do bhroinne, Íosa.', 'published'],
			['Holy Mary, Mother of God,', 'A Naomh-Mhuire, a Mháthair Dé,', 'published'],
			['pray for us sinners, now and at the hour of our death. Amen.', 'guigh orainn, na peacaigh, anois agus ar uair ár mbáis. Amen.', 'published'],
		]
	},
	{
		key: 'glory-be-rosary',
		title: 'Glóir don Athair',
		source: CUMANN,
		rows: [
			['Glory be to the Father, and to the Son, and to the Holy Ghost.', 'Glóir don Athair, agus don Mhac, agus don Spiorad Naomh.', 'published'],
			['As it was in the beginning, is now, and ever shall be, world without end. Amen.', 'Mar a bhí ar dtús, mar atá fós, mar a bheidh, le saol na saol. Amen.', 'published'],
		]
	},
	{
		key: 'fatima-prayer-rosary',
		title: 'Paidir Fatima',
		source: VICIPEID,
		rows: [
			['O my Jesus, forgive us our sins, save us from the fires of hell,', 'Ó a Íosa, maith dúinn ár bpeacaí, saor sinn ó thinte Ifrinn,', 'published'],
			['lead all souls to Heaven, especially those most in need of Thy mercy.', 'agus stiúir anam gach duine go flaithis Dé, go háirithe iad siúd atá i bhfíorghéarghá do thrócaire.', 'published'],
		]
	},
	{
		key: 'the-mysteries-set-names-and-announcements',
		title: 'Na Rúndiamhra',
		rows: [
			['The Joyful Mysteries', 'Na Rúndiamhra Sólásacha', 'mine'],
			['The First Joyful Mystery: The Annunciation', 'An Chéad Rúndiamhair Shólásach: Teachtaireacht an Aingil', 'mine'],
			['The Second Joyful Mystery: The Visitation', 'An Dara Rúndiamhair Shólásach: An Fiosrú', 'mine'],
			['The Third Joyful Mystery: The Nativity', 'An Tríú Rúndiamhair Shólásach: Breith ár dTiarna', 'mine'],
			['The Fourth Joyful Mystery: The Presentation in the Temple', 'An Ceathrú Rúndiamhair Shólásach: An Toirbhirt sa Teampall', 'mine'],
			['The Fifth Joyful Mystery: The Finding in the Temple', 'An Cúigiú Rúndiamhair Shólásach: Fáil an Linbh Íosa sa Teampall', 'mine'],
			['The Sorrowful Mysteries', 'Na Rúndiamhra Dólásacha', 'mine'],
			['The First Sorrowful Mystery: The Agony in the Garden', 'An Chéad Rúndiamhair Dhólásach: An tAllas Fola sa Ghairdín', 'mine'],
			['The Second Sorrowful Mystery: The Scourging at the Pillar', 'An Dara Rúndiamhair Dhólásach: An Sciúrsáil ag an bPiléar', 'mine'],
			['The Third Sorrowful Mystery: The Crowning with Thorns', 'An Tríú Rúndiamhair Dhólásach: An Corónú le Deilgne', 'mine'],
			['The Fourth Sorrowful Mystery: The Carrying of the Cross', 'An Ceathrú Rúndiamhair Dhólásach: Iompar na Croise', 'mine'],
			['The Fifth Sorrowful Mystery: The Crucifixion', 'An Cúigiú Rúndiamhair Dhólásach: An Céasadh', 'mine'],
			['The Glorious Mysteries', 'Na Rúndiamhra Glórmhara', 'mine'],
			['The First Glorious Mystery: The Resurrection', 'An Chéad Rúndiamhair Ghlórmhar: An tAiséirí', 'mine'],
			['The Second Glorious Mystery: The Ascension', 'An Dara Rúndiamhair Ghlórmhar: An Deascabháil', 'mine'],
			['The Third Glorious Mystery: The Descent of the Holy Ghost', 'An Tríú Rúndiamhair Ghlórmhar: Tuirlingt an Spioraid Naoimh', 'mine'],
			['The Fourth Glorious Mystery: The Assumption of Mary', 'An Ceathrú Rúndiamhair Ghlórmhar: Deastógáil Mhuire', 'mine'],
			['The Fifth Glorious Mystery: The Coronation of Mary', 'An Cúigiú Rúndiamhair Ghlórmhar: Corónú Mhuire', 'mine'],
		]
	},
	{
		key: 'hail-holy-queen-rosary',
		title: 'Salve Regina',
		source: MUIRE,
		rows: [
			['Hail, holy Queen, Mother of mercy,', 'Go mbeannaítear duit, a Bhanríon, a Mháthair na trócaire,', 'published'],
			['our life, our sweetness, and our hope.', 'ár mbeatha, ár milseacht, is ár ndóchas, go mba bheannaithe duit.', 'published'],
			['To thee do we cry, poor banished children of Eve.', 'Is ortsa a ghlaoimid, clann bhocht dhíbeartha Éabha;', 'published'],
			['To thee do we send up our sighs, mourning and weeping in this valley of tears.', 'is chugat a chuirimid suas ár n-osnaí, ag caoineadh agus ag gol, sa ghleann seo na ndeor.', 'published'],
			['Turn then, most gracious advocate, thine eyes of mercy toward us,', 'Ar an ábhar sin, ós tú ár n-abhcóide, iompaigh orainn do shúile atá lán de thrua.', 'published'],
			['and after this our exile, show unto us the blessed fruit of thy womb, Jesus.', 'Agus, tar éis na deoraíochta seo, taispeáin dúinn Íosa, toradh beannaithe do bhroinne,', 'published'],
			['O clement, O loving, O sweet Virgin Mary.', 'a Mhaighdean Mhuire cheansa, ghrámhar, mhilis.', 'published'],
		]
	},
	{
		key: 'closing-prayer-rosary',
		title: 'Paidir Chríochnaithe',
		source: { name: 'the Raphoe diocese’s Paidreacha as Gaeilge and the bishops’ Muire (2024)', url: RAPHOE.url, respelled: true },
		rows: [
			['Pray for us, O holy Mother of God.', 'Guigh orainn, a Naomh-Mháthair Dé.', 'book'],
			['That we may be made worthy of the promises of Christ.', 'Ionas go mb’fhiú sinn geallúna Chríost a fháil.', 'book'],
			['Let us pray. O God, whose only begotten Son, by His life, death, and resurrection, has purchased for us the rewards of eternal life,', 'Guímis. A Dhia, ar shaothraigh d’aon Mhac an bheatha shíoraí mar luach saothair dúinn lena bheatha, lena bhás agus lena aiséirí;', 'book'],
			['grant, we beseech Thee, that meditating upon these mysteries of the Most Holy Rosary of the Blessed Virgin Mary,', 'tabhair dúinn, impímid ort, i ndiaidh machnamh a dhéanamh ar na Rúndiamhra seo i bPaidrín rónaofa na Maighdine Beannaithe Muire,', 'book'],
			['we may imitate what they contain and obtain what they promise, through the same Christ our Lord. Amen.', 'go ndéanfaimid an méid a chomhairlíonn siad agus go bhfaighimid an méid a gheallann siad, tríd an Chríost chéanna, ár dTiarna. Amen.', 'book'],
		]
	},
	{
		key: 'how-every-litany-opens',
		title: 'Tús gach liodáin',
		source: { ...CATECHISM, url: `${CATECHISM.url}/page/n45` },
		rows: [
			['Lord, have mercy on us.', 'A Thiarna, déan trócaire orainn.', 'book'],
			['Christ, have mercy on us.', 'A Chríost, déan trócaire orainn.', 'book'],
			['Lord, have mercy on us.', 'A Thiarna, déan trócaire orainn.', 'book'],
			['Christ, hear us.', 'A Chríost, éist linn.', 'book'],
			['Christ, graciously hear us.', 'A Chríost, éist go ceansa linn.', 'book'],
			['God the Father of heaven,', 'A Dhia, a Athair na bhflaitheas,', 'book'],
			['have mercy on us.', 'déan trócaire orainn.', 'book'],
			['God the Son, Redeemer of the world,', 'A Mhic Dé, a Fhuascailteoir an domhain,', 'book'],
			['God the Holy Ghost,', 'A Dhia, a Spioraid Naoimh,', 'book'],
			['Holy Trinity, one God,', 'A Thríonóid Naofa, a aon Dia amháin,', 'book'],
		]
	},
	{
		key: 'litany-of-st-joseph',
		title: 'Liodán Naomh Iósaef',
		rows: [
			['pray for us.', 'guigh orainn.', 'mine'],
			['Holy Mary,', 'A Naomh-Mhuire,', 'mine'],
			['Saint Joseph,', 'A Naomh Iósaef,', 'mine'],
			['Renowned offspring of David,', 'A Shliocht oirirc Dháiví,', 'mine'],
			['Light of Patriarchs,', 'A Sholas na n-ardaithreacha,', 'mine'],
			['Spouse of the Mother of God,', 'A Chéile Mháthar Dé,', 'mine'],
			['Chaste guardian of the Virgin,', 'A Chaomhnóir gheanmnaí na Maighdine,', 'mine'],
			['Foster father of the Son of God,', 'A Athair altrama Mhic Dé,', 'mine'],
			['Diligent protector of Christ,', 'A Chosantóir dhícheallaigh Chríost,', 'mine'],
			['Head of the Holy Family,', 'A Cheann an Teaghlaigh Naofa,', 'mine'],
			['Joseph most just,', 'A Iósaef róchóir,', 'mine'],
			['Joseph most chaste,', 'A Iósaef rógheanmnaí,', 'mine'],
			['Joseph most prudent,', 'A Iósaef róchríonna,', 'mine'],
			['Joseph most strong,', 'A Iósaef róláidir,', 'mine'],
			['Joseph most obedient,', 'A Iósaef ró-umhail,', 'mine'],
			['Joseph most faithful,', 'A Iósaef ródhílis,', 'mine'],
			['Mirror of patience,', 'A Scáthán na foighne,', 'mine'],
			['Lover of poverty,', 'A Chara na bochtaineachta,', 'mine'],
			['Model of artisans,', 'A Eiseamláir na gceardaithe,', 'mine'],
			['Glory of home life,', 'A Ghlóir shaol an teaghlaigh,', 'mine'],
			['Guardian of virgins,', 'A Chaomhnóir na maighdean,', 'mine'],
			['Pillar of families,', 'A Chrann taca na dteaghlach,', 'mine'],
			['Solace of the wretched,', 'A Shólás na ndobrónach,', 'mine'],
			['Hope of the sick,', 'A Dhóchas na n-easlán,', 'mine'],
			['Patron of the dying,', 'A Phátrún na ndaoine atá ag fáil bháis,', 'mine'],
			['Terror of demons,', 'A Sceimhle na ndeamhan,', 'mine'],
			['Protector of Holy Church,', 'A Chosantóir na hEaglaise Naofa,', 'mine'],
			['He made him the lord of his household.', 'Cheap sé ina thiarna ar a theaghlach é.', 'mine'],
			['And prince over all his possessions.', 'Agus ina phrionsa ar a mhaoin uile.', 'mine'],
			['Let us pray.', 'Guímis.', 'mine'],
			['O God, in Thy ineffable providence Thou wert pleased to choose Blessed Joseph to be the spouse of Thy most holy Mother; grant, we beg Thee, that we may be worthy to have him for our intercessor in heaven whom on earth we venerate as our Protector: Thou who livest and reignest forever and ever. Amen.', 'A Dhia, de réir d’fhreastail do-inste ba thoil leat Iósaef beannaithe a roghnú mar chéile do do Mháthair rónaofa. Tugaimid onóir dó ar talamh mar ár gcosantóir; deonaigh dúinn, impímid ort, go mb’fhiú sinn é a bheith againn mar idirghuítheoir ar neamh. Tusa a mhaireann agus a rialaíonn trí shaol na saol. Amen.', 'mine'],
		]
	},
	{
		key: 'litany-of-our-lady',
		title: 'Liodán na Maighdine Muire',
		source: { name: 'Fr Peadar Ua Laoghaire’s catechism (1920) and An Choróin Mhuire Naofa (1979)', url: `${CATECHISM.url}/page/n46`, respelled: true },
		rows: [
			['pray for us.', 'guigh orainn.', 'book'],
			['Holy Mary,', 'A Naomh-Mhuire,', 'book'],
			['Holy Mother of God,', 'A Naomh-Mháthair Dé,', 'book'],
			['Holy Virgin of virgins,', 'A Naomh-Mhaighdean na maighdean,', 'book'],
			['Mother of Christ,', 'A Mháthair Chríost,', 'book'],
			['Mother of divine grace,', 'A Mháthair na ngrásta diaga,', 'book'],
			['Mother most pure,', 'A Mháthair róghlan,', 'book'],
			['Mother most chaste,', 'A Mháthair rógheanmnaí,', 'book'],
			['Mother inviolate,', 'A Mháthair gan truailliú,', 'book'],
			['Mother undefiled,', 'A Mháthair gan toibhéim,', 'book'],
			['Mother most amiable,', 'A Mháthair gheanúil,', 'book'],
			['Mother most admirable,', 'A Mháthair iontach,', 'book'],
			['Mother of good counsel,', 'A Mháthair na dea-chomhairle,', 'snippet'],
			['Mother of our Creator,', 'A Mháthair ár gCruthaitheora,', 'book'],
			['Mother of our Saviour,', 'A Mháthair ár Slánaitheora,', 'book'],
			['Virgin most prudent,', 'A Mhaighdean róeagnaí,', 'book'],
			['Virgin most venerable,', 'A Mhaighdean ró-onórach,', 'book'],
			['Virgin most renowned,', 'A Mhaighdean chlúmhail,', 'book'],
			['Virgin most powerful,', 'A Mhaighdean chumhachtach,', 'book'],
			['Virgin most merciful,', 'A Mhaighdean cheansa,', 'book'],
			['Virgin most faithful,', 'A Mhaighdean dhílis,', 'book'],
			['Mirror of justice,', 'A Scáthán an chirt,', 'book'],
			['Seat of wisdom,', 'A Chathaoir na heagna,', 'book'],
			['Cause of our joy,', 'A Chúis ár luathgháire,', 'book'],
			['Spiritual vessel,', 'A Shoitheach spioradálta,', 'book'],
			['Vessel of honour,', 'A Shoitheach onóra,', 'book'],
			['Singular vessel of devotion,', 'A Shoitheach cráifeachta faoi leith,', 'book'],
			['Mystical rose,', 'A Róis dhiamhair,', 'book'],
			['Tower of David,', 'A Thúir Dháiví,', 'book'],
			['Tower of ivory,', 'A Thúr eabhair,', 'book'],
			['House of gold,', 'A Theach óir,', 'book'],
			['Ark of the covenant,', 'A Áirc na Conartha,', 'book'],
			['Gate of heaven,', 'A Gheata na bhflaitheas,', 'book'],
			['Morning star,', 'A Réalta na maidine,', 'book'],
			['Health of the sick,', 'A Shláinte na n-easlán,', 'book'],
			['Refuge of sinners,', 'A Chumaraí na bpeacach,', 'book'],
			['Comforter of the afflicted,', 'A Shólás na ndobrónach,', 'book'],
			['Help of Christians,', 'A Chúnamh na gCríostaithe,', 'book'],
			['Queen of Angels,', 'A Bhanríon na n-aingeal,', 'book'],
			['Queen of Patriarchs,', 'A Bhanríon na n-ardaithreacha,', 'book'],
			['Queen of Prophets,', 'A Bhanríon na bhfáithe,', 'book'],
			['Queen of Apostles,', 'A Bhanríon na nAspal,', 'book'],
			['Queen of Martyrs,', 'A Bhanríon na Mairtíreach,', 'book'],
			['Queen of Confessors,', 'A Bhanríon na gCoinfeasóirí,', 'book'],
			['Queen of Virgins,', 'A Bhanríon na Maighdean,', 'book'],
			['Queen of all Saints,', 'A Bhanríon na naomh uile,', 'book'],
			['Queen conceived without original sin,', 'A Bhanríon a gabhadh gan peaca an tsinsir,', 'book'],
			['Queen assumed into heaven,', 'A Bhanríon a tógadh suas ar neamh,', 'snippet'],
			['Queen of the most holy Rosary,', 'A Bhanríon na Corónach Muire rónaofa,', 'book'],
			['Queen of peace,', 'A Bhanríon na Síochána,', 'snippet'],
			['Pray for us, O holy Mother of God.', 'Guigh orainn, a Naomh-Mháthair Dé.', 'mine'],
			['That we may be made worthy of the promises of Christ.', 'Ionas go mb’fhiú sinn geallúna Chríost a fháil.', 'mine'],
			['Let us pray.', 'Guímis.', 'mine'],
			['Grant, we beseech Thee, O Lord God, that we Thy servants may enjoy perpetual health of mind and body, and by the glorious intercession of blessed Mary, ever Virgin, be delivered from present sorrow and enjoy eternal gladness. Through Christ our Lord. Amen.', 'A Thiarna Dia, impímid ort sláinte bhuan aigne agus coirp a dheonú dúinne, do sheirbhísigh. Trí idirghuí ghlórmhar na Maighdine Beannaithe Muire, Síor-Ógh, saor sinn ón mbrón atá orainn anois agus tabhair dúinn aoibhneas síoraí. Trí Chríost ár dTiarna. Amen.', 'mine'],
		]
	},
	{
		key: 'litany-of-the-sacred-heart',
		title: 'Liodán an Chroí Naofa',
		rows: [
			['have mercy on us.', 'déan trócaire orainn.', 'mine'],
			['Heart of Jesus, Son of the Eternal Father,', 'A Chroí Íosa, Mac an Athar Shíoraí,', 'mine'],
			['Heart of Jesus, formed by the Holy Ghost in the womb of the Virgin Mother,', 'A Chroí Íosa, a dhealbhaigh an Spiorad Naomh i mbroinn do Mháthar, Muire Ógh,', 'mine'],
			['Heart of Jesus, substantially united to the Word of God,', 'A Chroí Íosa, atá aontaithe go substaintiúil le Briathar Dé,', 'mine'],
			['Heart of Jesus, of infinite majesty,', 'A Chroí Íosa, nach bhfuil teorainn le do mhórgacht,', 'mine'],
			['Heart of Jesus, sacred temple of God,', 'A Chroí Íosa, a Theampall naofa Dé,', 'mine'],
			['Heart of Jesus, tabernacle of the Most High,', 'A Chroí Íosa, a Thaibearnacal an Té is Airde,', 'mine'],
			['Heart of Jesus, house of God and gate of heaven,', 'A Chroí Íosa, a Theach Dé agus a Gheata na bhflaitheas,', 'mine'],
			['Heart of Jesus, burning furnace of charity,', 'A Chroí Íosa, a Fhoirnéis lasta na carthanachta,', 'mine'],
			['Heart of Jesus, abode of justice and love,', 'A Chroí Íosa, a Áras na fíréantachta agus an ghrá,', 'mine'],
			['Heart of Jesus, full of goodness and love,', 'A Chroí Íosa, atá lán de mhaitheas agus de ghrá,', 'mine'],
			['Heart of Jesus, abyss of all virtues,', 'A Chroí Íosa, a Aibhéis na suáilcí uile,', 'mine'],
			['Heart of Jesus, most worthy of all praise,', 'A Chroí Íosa, a bhfuil gach moladh tuillte agat,', 'mine'],
			['Heart of Jesus, king and centre of all hearts,', 'A Chroí Íosa, a Rí agus a Lár na gcroíthe uile,', 'mine'],
			['Heart of Jesus, in whom are all the treasures of wisdom and knowledge,', 'A Chroí Íosa, ina bhfuil stóir uile na heagna agus an eolais,', 'mine'],
			['Heart of Jesus, in whom dwells the fullness of divinity,', 'A Chroí Íosa, ina gcónaíonn iomláine na diagachta,', 'mine'],
			['Heart of Jesus, in whom the Father was well pleased,', 'A Chroí Íosa, dár thug an tAthair a ghnaoi,', 'mine'],
			['Heart of Jesus, of whose fullness we have all received,', 'A Chroí Íosa, ar ghlacamar uile as a lánmhaireacht,', 'mine'],
			['Heart of Jesus, desire of the everlasting hills,', 'A Chroí Íosa, a Mhian na gcnoc síoraí,', 'mine'],
			['Heart of Jesus, patient and most merciful,', 'A Chroí Íosa, atá foighneach agus lán de thrócaire,', 'mine'],
			['Heart of Jesus, enriching all who invoke Thee,', 'A Chroí Íosa, a shaibhríonn gach duine a ghlaonn ort,', 'mine'],
			['Heart of Jesus, fountain of life and holiness,', 'A Chroí Íosa, a Thobar na beatha agus na naofachta,', 'mine'],
			['Heart of Jesus, propitiation for our sins,', 'A Chroí Íosa, a Íobairt sásaimh ar ár bpeacaí,', 'mine'],
			['Heart of Jesus, loaded down with opprobrium,', 'A Chroí Íosa, a d’iompair ualach na haithise,', 'mine'],
			['Heart of Jesus, bruised for our offences,', 'A Chroí Íosa, a bascadh as ucht ár gcionta,', 'mine'],
			['Heart of Jesus, obedient unto death,', 'A Chroí Íosa, a bhí umhal go bás,', 'mine'],
			['Heart of Jesus, pierced with a lance,', 'A Chroí Íosa, a tolladh le sleá,', 'mine'],
			['Heart of Jesus, source of all consolation,', 'A Chroí Íosa, a Fhoinse gach sóláis,', 'mine'],
			['Heart of Jesus, our life and resurrection,', 'A Chroí Íosa, ár mbeatha agus ár n-aiséirí,', 'mine'],
			['Heart of Jesus, our peace and reconciliation,', 'A Chroí Íosa, ár síocháin agus ár n-athmhuintearas,', 'mine'],
			['Heart of Jesus, victim for our sins,', 'A Chroí Íosa, a Íobairt ar son ár bpeacaí,', 'mine'],
			['Heart of Jesus, salvation of those who trust in Thee,', 'A Chroí Íosa, a Shlánú na ndaoine a chuireann a ndóchas ionat,', 'mine'],
			['Heart of Jesus, hope of those who die in Thee,', 'A Chroí Íosa, a Dhóchas na ndaoine a fhaigheann bás ionat,', 'mine'],
			['Heart of Jesus, delight of all the Saints,', 'A Chroí Íosa, a Aoibhneas na naomh uile,', 'mine'],
			['Jesus, meek and humble of heart.', 'A Íosa, atá ceansa uiríseal ó chroí.', 'mine'],
			['Make our hearts like unto Thine.', 'Déan ár gcroíthe cosúil le do Chroí féin.', 'mine'],
			['Let us pray.', 'Guímis.', 'mine'],
			['Almighty and eternal God, look upon the Heart of Thy most beloved Son, and upon the praises and satisfaction which He offers Thee in the name of sinners; and to those who implore Thy mercy, in Thy great goodness, grant forgiveness in the name of the same Jesus Christ, Thy Son, who liveth and reigneth with Thee, world without end. Amen.', 'A Dhia uilechumhachtaigh shíoraí, féach ar Chroí do Mhic ró-ionúin agus ar an moladh agus ar an sásamh a ofrálann sé duit thar ceann na bpeacach. Le barr do mhaitheasa, tabhair maithiúnas dóibh siúd a impíonn trócaire ort, in ainm do Mhic chéanna, Íosa Críost, a mhaireann agus a rialaíonn leatsa trí shaol na saol. Amen.', 'mine'],
		]
	},
	{
		key: 'litany-of-the-most-precious-blood',
		title: 'Liodán na Fola Róluachmhaire',
		rows: [
			['save us.', 'slánaigh sinn.', 'mine'],
			['Blood of Christ, only-begotten Son of the Eternal Father,', 'A Fhuil Chríost, Aonmhac an Athar Shíoraí,', 'mine'],
			['Blood of Christ, Incarnate Word of God,', 'A Fhuil Chríost, Briathar Dé a ghlac colainn dhaonna,', 'mine'],
			['Blood of Christ, of the New and Eternal Testament,', 'A Fhuil Chríost, a Fhuil an Nuathiomna Shíoraí,', 'mine'],
			['Blood of Christ, falling upon the earth in the Agony,', 'A Fhuil Chríost, a thit go talamh san Anbhroid sa Ghairdín,', 'mine'],
			['Blood of Christ, shed profusely in the Scourging,', 'A Fhuil Chríost, a doirteadh go fras sa Sciúrsáil,', 'mine'],
			['Blood of Christ, flowing forth in the Crowning with Thorns,', 'A Fhuil Chríost, a shil sa Chorónú le Deilgne,', 'mine'],
			['Blood of Christ, poured out on the Cross,', 'A Fhuil Chríost, a doirteadh ar an gCros,', 'mine'],
			['Blood of Christ, price of our salvation,', 'A Fhuil Chríost, a Luach ár slánaithe,', 'mine'],
			['Blood of Christ, without which there is no forgiveness,', 'A Fhuil Chríost, nach bhfuil maithiúnas ann gan í,', 'mine'],
			['Blood of Christ, Eucharistic drink and refreshment of souls,', 'A Fhuil Chríost, a ólaimid san Eocairist agus a níonn ár n-anamacha,', 'mine'],
			['Blood of Christ, stream of mercy,', 'A Fhuil Chríost, a Shruth na trócaire,', 'mine'],
			['Blood of Christ, victor over demons,', 'A Fhuil Chríost, a rug bua ar na deamhain,', 'mine'],
			['Blood of Christ, courage of Martyrs,', 'A Fhuil Chríost, a Mhisneach na Mairtíreach,', 'mine'],
			['Blood of Christ, strength of Confessors,', 'A Fhuil Chríost, a Neart na gCoinfeasóirí,', 'mine'],
			['Blood of Christ, bringing forth Virgins,', 'A Fhuil Chríost, a ghineann maighdeana,', 'mine'],
			['Blood of Christ, help of those in peril,', 'A Fhuil Chríost, a Thaca na ndaoine i gcontúirt,', 'mine'],
			['Blood of Christ, relief of the burdened,', 'A Fhuil Chríost, a Fhaoiseamh na ndaoine faoi ualach,', 'mine'],
			['Blood of Christ, solace in sorrow,', 'A Fhuil Chríost, a Shólás sa bhrón,', 'mine'],
			['Blood of Christ, hope of the penitent,', 'A Fhuil Chríost, a Dhóchas na n-aithríoch,', 'mine'],
			['Blood of Christ, consolation of the dying,', 'A Fhuil Chríost, a Shólás na ndaoine atá ag fáil bháis,', 'mine'],
			['Blood of Christ, peace and tenderness of hearts,', 'A Fhuil Chríost, a Shíocháin agus a Mhilseacht na gcroíthe,', 'mine'],
			['Blood of Christ, pledge of eternal life,', 'A Fhuil Chríost, a Gheall na beatha síoraí,', 'mine'],
			['Blood of Christ, freeing souls from purgatory,', 'A Fhuil Chríost, a shaorann anamacha as Purgadóir,', 'mine'],
			['Blood of Christ, most worthy of all glory and honour,', 'A Fhuil Chríost, a bhfuil gach glóir agus onóir dlite duit,', 'mine'],
			['Thou hast redeemed us, O Lord, in Thy Blood.', 'D’fhuascail tú sinn, a Thiarna, le d’Fhuil.', 'mine'],
			['And made us, for our God, a kingdom.', 'Agus rinne tú dínn ríocht dár nDia.', 'mine'],
			['Let us pray.', 'Guímis.', 'mine'],
			['Almighty and eternal God, Thou hast appointed Thine only-begotten Son the Redeemer of the world, and willed to be appeased by His Blood. Grant, we beg of Thee, that we may worthily adore this price of our salvation, and through its power be safeguarded from the evils of the present life, so that we may rejoice in its fruits forever in heaven. Through the same Christ our Lord. Amen.', 'A Dhia uilechumhachtaigh shíoraí, cheap tú d’Aonmhac mar Fhuascailteoir an domhain agus ba thoil leat go dtabharfaí sásamh duit lena Fhuil. Deonaigh dúinn, impímid ort, an Fhuil seo, luach ár slánaithe, a adhradh mar is cuí. Cosain sinn trína cumhacht ar gach olc sa saol seo, ionas go mbeidh a toradh ina ábhar lúcháire dúinn go deo ar neamh. Tríd an gCríost céanna, ár dTiarna. Amen.', 'mine'],
		]
	},
	{
		key: 'lamb-of-god-end-of-every-litany',
		title: 'A Uain Dé',
		source: { ...CATECHISM, url: `${CATECHISM.url}/page/n47` },
		rows: [
			['Lamb of God, who takest away the sins of the world,', 'A Uain Dé, a thógann peacaí an domhain,', 'book'],
			['spare us, O Lord.', 'ná daor sinn, a Thiarna.', 'book'],
			['Lamb of God, who takest away the sins of the world,', 'A Uain Dé, a thógann peacaí an domhain,', 'book'],
			['graciously hear us, O Lord.', 'deonaigh éisteacht linn, a Thiarna.', 'book'],
			['Lamb of God, who takest away the sins of the world,', 'A Uain Dé, a thógann peacaí an domhain,', 'book'],
			['have mercy on us.', 'déan trócaire orainn, a Thiarna.', 'book'],
		]
	},
	{
		key: 'st-michael-the-archangel',
		title: 'Naomh Mícheál Ardaingeal',
		source: { name: 'the bishops’ prayers after Low Mass (1957)', url: 'https://archive.org/details/sim_furrow-ie_1957-11_8_11/page/n54', respelled: true },
		rows: [
			['Saint Michael the Archangel,', 'A Mhíchíl naofa, a Ardaingil,', 'book'],
			['Saint Michael the Archangel, defend us in battle. Be our protection against the wickedness and snares of the devil. May God rebuke him, we humbly pray, and do thou, O Prince of the heavenly host, by the power of God, thrust into hell Satan and all the evil spirits who prowl about the world seeking the ruin of souls. Amen.', 'A Mhíchíl naofa, a Ardaingil, cosain sinn sa chath, bí id gharda orainn in aghaidh urchóide agus cealg an diabhail. Impímid go humhal ar Dhia é a smachtú! Agus tusa, a phrionsa slua na bhflaitheas, teilg síos go hifreann le cumhacht Dé Sátan agus na hanspioraidí eile atá ag gluaiseacht ar fud an domhain chun anamacha a léirscrios. Amen.', 'book'],
		]
	},
	{
		key: 'prayer-to-st-joseph',
		title: 'Paidir chuig Naomh Iósaef',
		source: RAPHOE,
		rows: [
			['To thee, O blessed Joseph,', 'Is chugatsa, a Iósaef Bheannaithe,', 'book'],
			['To thee, O blessed Joseph, do we have recourse in our tribulation, and, having implored the help of thy thrice holy Spouse, we confidently invoke thy patronage also. By that charity wherewith thou wast united to the Immaculate Virgin Mother of God, and by that fatherly affection with which thou didst embrace the Child Jesus, we beseech thee and we humbly pray, that thou wouldst look graciously upon the inheritance which Jesus Christ hath purchased with His Blood, and assist us in our needs by thy power and strength.', 'Is chugatsa, a Iósaef Bheannaithe, a rithimid inár dtrioblóidí, agus, ag iarraidh cúnamh do Chéile rónaofa dúinn, cuirimid sinn féin le lán dóchas faoi do choimirce-se mar an gcéanna. As ucht an ghrá sin a dhlúthaigh thú leis an Mhaighdin gan smál, Máthair Dé, agus na ceana atharúla sin lenar fháisc tú an Leanbh Íosa le do chroí, iarraimid go humhal ort dearcadh anuas go grásúil ar an oidhreacht a cheannaigh Íosa Críost lena chuid fola, agus cuidiú a thabhairt dúinn inár riachtanas le d’idirghuí chumhachtach.', 'book'],
			['Most watchful guardian of the Holy Family, protect the chosen people of Jesus Christ; keep far from us, most loving father, all blight of error and corruption; mercifully assist us from heaven, most mighty defender, in this, our conflict against the powers of darkness. And, even as of old thou didst rescue the Child Jesus from the supreme peril of His life, so now defend God’s Holy Church from the snares of the enemy and from all adversity.', 'A Chosantóir ró-eagnaí an Teaghlaigh Naofa, glac clann dhílis Íosa Críost faoi do chúram; coinnigh amach uainn, a Athair róghrámhar, gach smál earráide agus truaillíochta; tabhair do chabhair go ceanúil ó neamh dúinn, a Chosantóir róchumhachtaigh, sa troid seo againn le cumhachtaí an dorchadais; agus mar a shábháil tú an Leanbh Íosa am amháin ar gharchontúirt a bháis, cosain Naomh-Eaglais Dé anois ar cheilg a námhad agus ar gach mí-ádh.', 'book'],
			['Keep us one and all under thy continual protection, that we may be supported by thine example and thine assistance; may be enabled to lead a holy life, die a happy death, and come at last to the possession of everlasting happiness in heaven. Amen.', 'Cumhdaigh gach aoinneach againn le do shíorchoimirce sa chruth go leanfaimid do shompla agus, ar scáth do chúnaimh, go mb’fhéidir linn saol cráifeach a chaitheamh, bás naofa a fháil, agus aoibhneas síoraí a ghnóthú ar neamh. Amen.', 'book'],
		]
	},
	{
		key: 'o-lord-grant-us-priests',
		title: 'A Thiarna, tabhair dúinn sagairt',
		rows: [
			['O Lord, grant us priests.', 'A Thiarna, tabhair dúinn sagairt.', 'mine'],
			['O Lord, grant us holy priests.', 'A Thiarna, tabhair dúinn sagairt naofa.', 'mine'],
			['O Lord, grant us many holy priests.', 'A Thiarna, tabhair dúinn mórán sagart naofa.', 'mine'],
			['O Lord, grant us many holy religious vocations.', 'A Thiarna, tabhair dúinn mórán gairmeacha naofa chun na beatha rialta.', 'mine'],
			['O Lord, grant us many holy Catholic families.', 'A Thiarna, tabhair dúinn mórán teaghlach naofa Caitliceach.', 'mine'],
			['St Pius X, pray for us.', 'A Naomh Pius X, guigh orainn.', 'mine'],
		]
	},
	{
		key: 'the-angelus',
		title: 'Fáilte an Aingil',
		source: MUIRE,
		rows: [
			['The Angel of the Lord declared unto Mary.', 'Tháinig Aingeal an Tiarna le scéala chun Muire.', 'published'],
			['And she conceived of the Holy Ghost.', 'Agus ghabh sí ón Spiorad Naomh.', 'published'],
			['Hail Mary…', '’Sé do bheatha, a Mhuire…', 'published'],
			['Behold the handmaid of the Lord.', 'Féach, mise banóglach an Tiarna.', 'published'],
			['Be it done unto me according to thy word.', 'Go ndéantar liom de réir d’fhocail.', 'published'],
			['Hail Mary…', '’Sé do bheatha, a Mhuire…', 'published'],
			['And the Word was made flesh.', 'Agus ghlac an Briathar colainn dhaonna.', 'published'],
			['And dwelt among us.', 'Agus chónaigh Sé inár measc.', 'published'],
			['Hail Mary…', '’Sé do bheatha, a Mhuire…', 'published'],
			['Pray for us, O holy Mother of God.', 'Guigh orainn, a Naomh-Mháthair Dé.', 'published'],
			['That we may be made worthy of the promises of Christ.', 'Ionas go mb’fhiú sinn geallúna Chríost a fháil.', 'published'],
			['Let us pray.', 'Guímis.', 'published'],
			['Pour forth, we beseech Thee, O Lord, Thy grace into our hearts, that we, to whom the Incarnation of Christ Thy Son was made known by the message of an Angel, may by His Passion and Cross be brought to the glory of His Resurrection. Through the same Christ our Lord. Amen.', 'Doirt anuas, impímid, a Thiarna, do ghrásta inár gcroíthe, ionas, sinne a fuair fios, trí scéala an Aingil, ar theacht Chríost do Mhac i gcolainn dhaonna, go dtiocfaimis, trí luaíocht a pháise agus a chroise, chun glóire a aiséirí. Trí Chríost ár dTiarna. Amen.', 'published'],
		]
	},
	{
		key: 'regina-caeli',
		title: 'Regina Caeli',
		source: { ...PAIDREACHA, url: `${PAIDREACHA.url}/page/n57` },
		rows: [
			['Queen of Heaven, rejoice, alleluia.', 'Déan gairdeas, a Bhanríon na bhflaitheas, alleluia.', 'book'],
			['For He whom thou didst merit to bear, alleluia,', 'Óir, an Té arbh fhiú thú é a iompar, alleluia,', 'book'],
			['Hath risen, as He said, alleluia.', 'D’aiséirigh sé mar dúirt, alleluia.', 'book'],
			['Pray for us to God, alleluia.', 'Guigh orainn chun Dé, alleluia.', 'book'],
			['Rejoice and be glad, O Virgin Mary, alleluia.', 'Déan áthas agus gairdeas, a Mhaighdean Mhuire, alleluia.', 'book'],
			['For the Lord hath risen indeed, alleluia.', 'Óir d’éirigh an Tiarna go fíor, alleluia.', 'book'],
			['Let us pray.', 'Guímis.', 'book'],
			['O God, who by the resurrection of Thy Son, our Lord Jesus Christ, didst vouchsafe to give joy to the world; grant, we beseech Thee, that through His Mother, the Virgin Mary, we may obtain the joys of everlasting life. Through the same Christ our Lord. Amen.', 'A Dhia, a dheonaigh áthas a thabhairt don domhan trí aiséirí do Mhic, ár dTiarna Íosa Críost, tabhair dúinn, impímid ort, trí idirghuí na Maighdine Muire, a Mháthair, go bhfaighimis gairdeas na beatha síoraí. Tríd an gCríost chéanna ár dTiarna. Amen.', 'book'],
		]
	},
	{
		key: 'may-the-divine-assistance',
		title: 'Go raibh cúnamh Dé',
		source: { ...PAIDREACHA, url: `${PAIDREACHA.url}/page/n57` },
		rows: [
			['May the divine assistance remain always with us.', 'Go bhfana cabhair Dé againn de shíor.', 'book'],
			['And may the souls of the faithful departed, through the mercy of God, rest in peace. Amen.', 'Agus go bhfaighe anamacha na bhfíréan suaimhneas síoraí trí thrócaire Dé. Amen.', 'book'],
			['In the name of the Father, and of the Son, and of the Holy Ghost. Amen.', 'In ainm an Athar agus an Mhic agus an Spioraid Naoimh. Amen.', 'book'],
		]
	},
	{
		key: 'guardian-angel-family-prayers-page',
		title: 'An tAingeal Coimhdeachta',
		source: { ...PAIDREACHA, respelled: false },
		rows: [
			['Angel of God, my guardian dear,', 'A Aingil ghil Dé, cuir mé faoi do smacht,', 'published'],
			['to whom God’s love commits me here,', 'mar d’ordaigh Mac grámhar Dé ina reacht,', 'published'],
			['ever this day be at my side,', 'seas le mo thaobh gach am den lá,', 'published'],
			['to light and guard, to rule and guide.', 'soilsigh is cosain is seol mé slán.', 'published'],
			['Amen.', 'Amen.', 'published'],
		]
	},
	{
		key: 'morning-offering-family-prayers-page',
		title: 'Ofráil na Maidine',
		source: { ...PAIDREACHA, url: `${PAIDREACHA.url}/page/n59` },
		rows: [
			['O Jesus, through the Immaculate Heart of Mary,', 'A Íosa, trí Chroí rógheanmnaí na Maighdine Muire,', 'book'],
			['I offer Thee my prayers, works, joys, and sufferings of this day,', 'ofrálaim duit paidreacha, gníomhartha, agus pianta an lae inniu', 'book'],
			['in union with the Holy Sacrifice of the Mass throughout the world.', 'ar intinní uile do Chroí rónaofa, agus go háirithe ar intinní ár nAthar naofa an Pápa.', 'book'],
			['Amen.', 'Amen.', 'mine'],
		]
	},
	{
		key: 'hail-mary-family-prayers-page',
		title: '’Sé do bheatha, a Mhuire',
		source: MUIRE,
		rows: [
			['Hail Mary, full of grace, the Lord is with thee;', '’Sé do bheatha, a Mhuire, atá lán de ghrásta. Tá an Tiarna leat.', 'published'],
			['blessed art thou among women,', 'Is beannaithe thú idir mhná,', 'published'],
			['and blessed is the fruit of thy womb, Jesus.', 'agus is beannaithe toradh do bhroinne, Íosa.', 'published'],
			['', '', 'published'],
			['Holy Mary, Mother of God,', 'A Naomh-Mhuire, a Mháthair Dé,', 'published'],
			['pray for us sinners, now and at the hour of our death.', 'guigh orainn, na peacaigh, anois agus ar uair ár mbáis.', 'published'],
			['Amen.', 'Amen.', 'published'],
		]
	},
	{
		key: 'our-father-family-prayers-page',
		title: 'Ár nAthair',
		source: ORDER_OF_MASS,
		rows: [
			['Our Father, who art in heaven,', 'Ár nAthair atá ar neamh,', 'published'],
			['hallowed be Thy name;', 'go naofar d’ainm,', 'published'],
			['Thy kingdom come;', 'go dtaga do ríocht,', 'published'],
			['Thy will be done on earth as it is in heaven.', 'go ndéantar do thoil ar an talamh, mar a dhéantar ar neamh.', 'published'],
			['', '', 'published'],
			['Give us this day our daily bread;', 'Ár n-arán laethúil tabhair dúinn inniu,', 'published'],
			['and forgive us our trespasses', 'agus maith dúinn ár bhfiacha,', 'published'],
			['as we forgive those who trespass against us;', 'mar a mhaithimidne dár bhféichiúna féin,', 'published'],
			['and lead us not into temptation,', 'agus ná lig sinn i gcathú,', 'published'],
			['but deliver us from evil. Amen.', 'ach saor sinn ó olc. Amen.', 'published'],
		]
	},
	{
		key: 'grace-before-meals-family-prayers-page',
		title: 'Altú roimh Bhia',
		source: { ...PAIDREACHA, url: `${PAIDREACHA.url}/page/n58` },
		rows: [
			['Bless us, O Lord, and these Thy gifts,', 'Beannacht ó Dhia orainn féin', 'book'],
			['which we are about to receive from Thy bounty,', 'agus ar an mbeatha seo a thug sé dúinn as a rathúnas:', 'book'],
			['through Christ our Lord.', 'trí Chríost ár dTiarna.', 'book'],
			['Amen.', 'Amen.', 'book'],
		]
	},
	{
		key: 'grace-after-meals-family-prayers-page',
		title: 'Altú tar éis Bia',
		source: { ...PAIDREACHA, url: `${PAIDREACHA.url}/page/n58` },
		rows: [
			['We give Thee thanks, Almighty God,', 'Tugaimid buíochas duit', 'book'],
			['for all Thy benefits,', 'ar son do bhronntanas uile, a Dhia uilechumhachtach,', 'book'],
			['who livest and reignest world without end. Amen.', 'a mhaireann agus a rialaíonn trí shaol na saol. Amen.', 'book'],
			['', '', 'book'],
			['May the souls of the faithful departed,', 'Go bhfaighe anamacha na bhfíréan', 'book'],
			['through the mercy of God, rest in peace. Amen.', 'suaimhneas síoraí trí thrócaire Dé. Amen.', 'book'],
		]
	},
	{
		key: 'salve-regina-family-prayers-page',
		title: 'Salve Regina',
		source: MUIRE,
		rows: [
			['Hail, holy Queen, Mother of mercy,', 'Go mbeannaítear duit, a Bhanríon, a Mháthair na trócaire,', 'published'],
			['our life, our sweetness, and our hope.', 'ár mbeatha, ár milseacht, is ár ndóchas, go mba bheannaithe duit.', 'published'],
			['To thee do we cry, poor banished children of Eve.', 'Is ortsa a ghlaoimid, clann bhocht dhíbeartha Éabha;', 'published'],
			['To thee do we send up our sighs,', 'is chugat a chuirimid suas ár n-osnaí,', 'published'],
			['mourning and weeping in this valley of tears.', 'ag caoineadh agus ag gol, sa ghleann seo na ndeor.', 'published'],
			['Turn then, most gracious advocate,', 'Ar an ábhar sin, ós tú ár n-abhcóide,', 'published'],
			['thine eyes of mercy toward us,', 'iompaigh orainn do shúile atá lán de thrua.', 'published'],
			['and after this our exile,', 'Agus, tar éis na deoraíochta seo,', 'published'],
			['show unto us the blessed fruit of thy womb, Jesus.', 'taispeáin dúinn Íosa, toradh beannaithe do bhroinne,', 'published'],
			['O clement, O loving, O sweet Virgin Mary.', 'a Mhaighdean Mhuire cheansa, ghrámhar, mhilis.', 'published'],
		]
	},
	{
		key: 'the-memorare-family-prayers-page',
		title: 'Cuimhnigh',
		source: MUIRE,
		rows: [
			['Remember, O most gracious Virgin Mary,', 'Cuimhnigh, a Mhaighdean Mhuire róghrámhar,', 'published'],
			['that never was it known that anyone who fled to thy protection,', 'nár chualathas trácht ar éinne riamh a chuir é féin faoi do choimirce', 'published'],
			['implored thy help, or sought thy intercession was left unaided.', 'ná a d’iarr cabhair ort ná a d’impigh d’idirghuí is gur theip tú air.', 'published'],
			['', '', 'published'],
			['Inspired by this confidence, I fly unto thee,', 'Lán de mhuinín asat, dá bhrí sin, rithim-se chugat,', 'published'],
			['O Virgin of virgins, my Mother.', 'a Mhaighdean na maighdean, is a Mháthair.', 'published'],
			['To thee do I come, before thee I stand, sinful and sorrowful.', 'Is chugatsa a thagaim, is os do chomhair a sheasaim, i mo pheacach bocht atuirseach.', 'published'],
			['O Mother of the Word Incarnate, despise not my petitions,', 'Ó, a Mháthair an Aonmhic, ná diúltaigh do m’urnaithe,', 'published'],
			['but in thy mercy hear and answer me. Amen.', 'ach éist leo go trócaireach agus freagair iad. Amen.', 'published'],
		]
	},
	{
		key: 'sub-tuum-praesidium-family-prayers-page',
		title: 'Sub Tuum Praesidium',
		source: { ...CATECHISM, url: `${CATECHISM.url}/page/n45` },
		rows: [
			['We fly to thy patronage, O holy Mother of God;', 'Cuirimid sinn féin faoi do choimirce, a Naomh-Mháthair Dé.', 'book'],
			['despise not our petitions in our necessities,', 'Ná diúltaigh dár n-urnaithe in am ár riachtanais,', 'book'],
			['but deliver us always from all dangers,', 'ach ón uile bhaol saor sinn,', 'book'],
			['O glorious and blessed Virgin. Amen.', 'a Mhaighdean ghlórmhar bheannaithe. Amen.', 'book'],
		]
	},
	{
		key: 'alma-redemptoris-mater-family-prayers-page',
		title: 'Alma Redemptoris Mater',
		source: { name: 'an tAthair Colmcille’s Urnaí na hOíche (1974)', url: 'https://archive.org/details/urnainahoiche0000tath' },
		rows: [
			['Loving Mother of the Redeemer, gate of heaven, star of the sea,', 'A Mháthair ghrámhar an tSlánaitheora, a dhoras neimhe atá ar síorleathadh romhainn, agus a réalta na mara:', 'snippet'],
			['assist thy people who have fallen yet strive to rise again.', 'tusa a dhéanann cúram den phobal, foir ar an muintir atá tite ar lár agus ardaigh iad as láib an pheaca.', 'snippet'],
			['To the wonderment of nature thou borest thy Creator,', 'Tusa a chuir alltacht ar an dúlra nuair a rug tú do thuismitheoir féin,', 'snippet'],
			['yet remainedst a virgin after as before,', 'agus tú i do mhaighdean roimhe sin agus ina dhiaidh,', 'snippet'],
			['thou who receivedst Gabriel’s joyful greeting,', 'tusa a chuala an beannú úd “Avé” ó bhéal an aingil Gaibriél,', 'snippet'],
			['have pity on us poor sinners. Amen.', 'déan trócaire orainne, na peacaigh. Amen.', 'snippet'],
		]
	},
	{
		key: 'come-holy-ghost-family-prayers-page',
		title: 'Tar, a Spioraid Naoimh',
		source: { name: 'the Veritas prayer book Let us pray (2004)', url: 'https://archive.org/details/letusprayprayerb0000unse' },
		rows: [
			['V. Come, Holy Ghost, fill the hearts of Thy faithful,', 'V. Tar, a Spioraid Naoimh, líon croíthe na bhfíréan,', 'snippet'],
			['and kindle in them the fire of Thy love.', 'agus las iontu tine do ghrá.', 'snippet'],
			['', '', 'mine'],
			['V. Send forth Thy Spirit and they shall be created.', 'V. Cuir amach uait do Spiorad agus cruthófar iad.', 'snippet'],
			['R. And Thou shalt renew the face of the earth.', 'R. Agus athnuafaidh tú dreach na talún.', 'mine'],
			['', '', 'mine'],
			['Let us pray.', 'Guímis.', 'mine'],
			['O God, who didst instruct the hearts of the faithful by the light of the Holy Ghost,', 'A Dhia, a mhúin croíthe na bhfíréan le solas an Spioraid Naoimh,', 'snippet'],
			['grant us in the same Spirit to be truly wise and ever to rejoice in His consolation.', 'deonaigh dúinn, sa Spiorad céanna, a bheith fíorchríonna agus lúcháir a dhéanamh i gcónaí ina shólás.', 'mine'],
			['Through Christ our Lord. Amen.', 'Trí Chríost ár dTiarna. Amen.', 'mine'],
		]
	},
	{
		key: 'anima-christi-family-prayers-page',
		title: 'Anima Christi',
		rows: [
			['Soul of Christ, sanctify me.', 'A Anam Chríost, naomhaigh mé.', 'mine'],
			['Body of Christ, save me.', 'A Chorp Chríost, slánaigh mé.', 'mine'],
			['Blood of Christ, inebriate me.', 'A Fhuil Chríost, meiscigh mé.', 'mine'],
			['Water from the side of Christ, wash me.', 'A Uisce ó thaobh Chríost, nigh mé.', 'mine'],
			['Passion of Christ, strengthen me.', 'A Pháis Chríost, neartaigh mé.', 'mine'],
			['O good Jesus, hear me.', 'A Íosa mhaith, éist liom.', 'mine'],
			['Within Thy wounds hide me.', 'I do chréachta folaigh mé.', 'mine'],
			['Suffer me not to be separated from Thee.', 'Ná lig dom scaradh leat.', 'mine'],
			['From the malignant enemy defend me.', 'Ón namhaid urchóideach cosain mé.', 'mine'],
			['In the hour of my death call me,', 'Ar uair mo bháis glaoigh orm,', 'mine'],
			['and bid me come unto Thee,', 'agus ordaigh dom teacht chugat,', 'mine'],
			['that with Thy saints I may praise Thee', 'ionas go molfainn thú in éineacht le do naoimh', 'mine'],
			['for ever and ever. Amen.', 'trí shaol na saol. Amen.', 'mine'],
		]
	},
	{
		key: 'spiritual-communion-family-prayers-page',
		title: 'Comaoineach Spioradálta',
		rows: [
			['My Jesus, I believe that Thou art present in the Most Holy Sacrament.', 'A Íosa, creidim go bhfuil tú i láthair sa tSacraimint Rónaofa.', 'mine'],
			['I love Thee above all things, and I desire to receive Thee into my soul.', 'Gráim thú thar gach ní, agus is mian liom thú a ghlacadh isteach i m’anam.', 'mine'],
			['Since I cannot now receive Thee sacramentally,', 'Ós rud é nach féidir liom thú a ghlacadh go sacraimintiúil anois,', 'mine'],
			['come at least spiritually into my heart.', 'tar isteach i mo chroí, go spioradálta ar a laghad.', 'mine'],
			['I embrace Thee as if Thou wert already there,', 'Fáiscim chugam thú amhail is dá mbeifeá ann cheana,', 'mine'],
			['and unite myself wholly to Thee.', 'agus aontaím mé féin go hiomlán leat.', 'mine'],
			['Never permit me to be separated from Thee. Amen.', 'Ná lig dom scaradh leat choíche. Amen.', 'mine'],
		]
	},
	{
		key: 'act-of-contrition-family-prayers-page',
		title: 'Gníomh Dóláis',
		source: { ...PAIDREACHA, url: `${PAIDREACHA.url}/page/n54` },
		rows: [
			['O my God, I am heartily sorry for having offended Thee,', 'A Dhia, tá doilíos croí orm gur chuir mé fearg ort,', 'book'],
			['and I detest all my sins because of Thy just punishments,', 'agus tá fuath fírinneach agam do mo pheacaí thar gach olc eile,', 'book'],
			['but most of all because they offend Thee, my God,', 'de bhrí go bhfuil siad míthaitneamhach i do láthairse, a Dhia,', 'book'],
			['who art all-good and deserving of all my love.', 'a thuilleann mo ghrá go hiomlán mar gheall ar do mhaitheas gan teorainn;', 'book'],
			['I firmly resolve, with the help of Thy grace,', 'agus tá rún daingean agam, le cúnamh do naomhghrásta,', 'book'],
			['to sin no more and to avoid the near occasions of sin. Amen.', 'gan fearg a chur ort arís go brách, agus mo bheatha a leasú. Amen.', 'book'],
		]
	},
	{
		key: 'faith-hope-charity-family-prayers-page',
		title: 'Creideamh, Dóchas agus Carthanacht',
		source: { ...PAIDREACHA, url: `${PAIDREACHA.url}/page/n54` },
		rows: [
			['Act of Faith:', 'Gníomh Creidimh:', 'book'],
			['O my God, I firmly believe that Thou art one God in three Divine Persons, Father, Son, and Holy Ghost. I believe that Thy Divine Son became man and died for our sins, and that He will come to judge the living and the dead.', 'A Dhia, creidim go daingean gur aon Dia amháin tú, Cruthaitheoir agus Ardtiarna neimhe agus talún, agus go bhfuil do chumhacht agus do mhaitheas gan teorainn. Creidim go daingean go bhfuil ionatsa, an t-aon Dia amháin, trí pearsana diaga, atá idirdhealaithe, agus comhionann i ngach uile ní, an tAthair agus an Mac agus an Spiorad Naomh. Creidim go daingean gur ghlac Dia an Mac, an dara Pearsa den Tríonóid rónaofa, colainn dhaonna; gur gabhadh ón Spiorad Naomh é, gur rugadh é ón Maighdean Muire; gur fhulaing sé páis agus go bhfuair sé bás ar an gcros chun sinne a fhuascailt agus a shlánú; gur éirigh sé an treas lá ó mhairbh; go ndeachaigh sé suas ar neamh; go dtiocfaidh sé i ndeireadh an tsaoil chun breithiúnas a thabhairt ar an gcine daonna; go dtabharfaidh sé aoibhneas síoraí do na dea-dhaoine, agus go ndaorfaidh sé na drochdhaoine chun pianta síoraí ifrinn. Creidim iad seo agus gach ní eile a mhúineann an Naomh-Eaglais Chaitliceach dúinn de bhrí gur tusa, a Dhia, an Fhírinne dhomheallta, a d’fhoilsigh iad, agus de bhrí gur ordaigh tú dúinn éisteacht leis an Eaglais ós í colún agus bunchloch na fírinne í. Sa chreideamh seo tá rún daingean agam, le cúnamh do naomhghrásta, mo bheatha a chaitheamh agus bás a fháil.', 'book'],
			['', '', 'book'],
			['Act of Hope:', 'Gníomh Dóchais:', 'book'],
			['O my God, relying on Thy infinite goodness and promises, I hope to obtain pardon of my sins, the help of Thy grace, and life everlasting, through the merits of Jesus Christ, my Lord and Redeemer.', 'A Dhia, a gheall go trócaireach, trí Íosa Críost, gach tabhartas, agus na flaithis féin, don dream a chomhlíonann d’aitheanta, tá muinín agam as do chumhacht, do mhaitheas, agus do thrócaire gan teorainn, agus as do naomhgheallúna a chomhlíonann tú i gcónaí. Dá bhrí sin, tá dóchas láidir agam go dtabharfaidh tú dom maithiúnas i mo pheacaí uile, agus grásta chun bheith dílis duit ar an saol seo ag déanamh na ndea-oibreacha a d’ordaigh tú, rud is rún liom anois a dhéanamh le do chúnamhsa. Agus tá dóchas agam freisin go dtabharfaidh tú aoibhneas síoraí dom ar an saol eile: trí mo Thiarna agus mo Shlánaitheoir Íosa Críost.', 'book'],
			['', '', 'book'],
			['Act of Charity:', 'Gníomh Carthanachta:', 'book'],
			['O my God, I love Thee above all things, with my whole heart and soul, because Thou art all-good and worthy of all my love. I love my neighbor as myself for the love of Thee. Amen.', 'A Dhia, gráim thú ó mo chroí agus ó m’anam go hiomlán agus thar gach uile ní, de bhrí go bhfuil tú rómhaith agus ró-iomlán agus go dtuilleann tú mo ghrá uile, agus ar do shonsa gráim mo chomharsa mar ghráim mé féin. Deonaigh, a Dhia, as ucht do thrócaire, i ndiaidh dom tú a ghráú ar an saol seo, go ngráfainn agus go sealbhóinn tú go síoraí ar neamh. Amen.', 'book'],
		]
	},
	{
		key: 'eternal-rest-family-prayers-page',
		title: 'Suaimhneas Síoraí',
		source: { ...PAIDREACHA, url: `${PAIDREACHA.url}/page/n57` },
		rows: [
			['V. Eternal rest grant unto them, O Lord.', 'V. Suaimhneas síoraí tabhair dóibh, a Thiarna.', 'mine'],
			['R. And let perpetual light shine upon them.', 'R. Agus go lonraí solas suthain orthu.', 'mine'],
			['', '', 'mine'],
			['V. May they rest in peace.', 'V. Go gcónaí siad faoi shuaimhneas.', 'mine'],
			['R. Amen.', 'R. Amen.', 'mine'],
			['', '', 'mine'],
			['May their souls and the souls of all the faithful departed,', 'Go bhfaighe a n-anamacha agus anamacha na bhfíréan go léir', 'mine'],
			['through the mercy of God, rest in peace. Amen.', 'suaimhneas síoraí trí thrócaire Dé. Amen.', 'book'],
		]
	},
	{
		key: 'night-prayer-family-prayers-page',
		title: 'Paidir na hOíche',
		source: { name: 'Fr Peadar Ua Laoghaire’s catechism (1920) and the bishops’ Na Paidreacha Coitianta (1955)', url: `${CATECHISM.url}/page/n45`, respelled: true },
		rows: [
			['Into Thy hands, O Lord, I commend my spirit.', 'Isteach i do láimh féin go nglacair mo spiorad, a Thiarna.', 'book'],
			['Keep us, O Lord, as the apple of Thine eye;', 'Coimeád sinn, a Thiarna, mar mhac imrisc do shúl;', 'mine'],
			['protect us under the shadow of Thy wings.', 'cosain sinn faoi scáth do sciathán.', 'mine'],
			['', '', 'mine'],
			['Jesus, Mary, and Joseph, I give you my heart and my soul.', 'A Íosa, a Mhuire, agus a Iósaef, tugaim daoibh mo chroí agus m’anam.', 'book'],
			['Amen.', 'Amen.', 'mine'],
		]
	}
] as const satisfies readonly IrishItem[];
