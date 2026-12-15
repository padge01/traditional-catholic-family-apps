import * as v from 'valibot';

const IrishPrayerSchema = v.object({
	text: v.pipe(v.string(), v.trim(), v.nonEmpty()),
	citation: v.pipe(v.string(), v.nonEmpty()),
	scan: v.pipe(v.string(), v.url())
});

export type IrishPrayer = v.InferOutput<typeof IrishPrayerSchema>;

function catechism(page: number, text: string, lastPage = page): IrishPrayer {
	const pages = page === lastPage ? `p. ${page}` : `pp. ${page}–${lastPage}`;
	return v.parse(IrishPrayerSchema, {
		text,
		citation: `An Teagasg Críosdaidhe (1920), ${pages}`,
		scan: `https://archive.org/details/teagasgcrosdai00ca/page/n${page + 3}`
	});
}

export const IRISH_PRAYERS = {
	ourFather: catechism(3, `Ár n-Athair atá ar Neamh, go naomhuíghthear t’ainim;
go dtagaidh do rígheacht;
go ndéantar do thoil ar an dtalamh mar a déantar ar neamh.
Ár n-arán laetheamhail tabhair dúinn indiu;
maith dhúinn ár gcionta mar mhaithimídne do chách a chiontuíghean i n-ár n-aghaidh;
agus ná leig sinn i gcaithíbh, acht saor sinn ó olc. Amen.`),
	hailMary: catechism(3, `Go mbeanuighthear duit, a Mhuire, lán de ghrástaibh.
Tá an Tighearna ad fhochair.
Is beanuighthe thu idir mhnáibh, agus is beanuighthe toradh do bhroinne, Íosa.

A Naomh Mhuire, a Mháthair Dé, guidh orainne na peacaig, anois agus ar uair ár mbáis! Amen.`),
	angelus: catechism(39, `V. Tháinig Aingeal an Tighearna le sgéala chum Muire.
R. Agus do ghaibh sí gein ó’n Spioraid Naomh.
Go mbeanuíghthear duit, a Mhuire, etc.

V. Féuch, mise cailín an Tighearna.
R. Go ndéintear liom do réir t’ fhocail.
Go mbeanuíghthear duit, a Mhuire, etc.

V. Agus do ghlac Mac Dé colan daona.
R. Agus do chómhnuig sé ’nár measg.
Go mbeanuighthear duit, a Mhuire, etc.

V. Guidh orainn, a naomh Mháthair Dé.
R. Ionus go mb’ fhiú sinn geallamhna Chríosd d’ fhághail.

An Ghuídhe.
Guidhmíd thu, a Thíghearna, do ghrásta do dhortadh go líonmhar i n-ár n-anamnacha,
ionus, tar éis fios d’ fhághail dúinn, tré theachtaireacht an aingil,
ar theacht Íosa Chríosd, do Mhic, i gcolan daona,
go dtiocfadh linn sroisint chum glóire a aiseiríghe
tré neart a pháise agus a chroise naomhtha,
tré Íosa Críosd ár dTighearna.—Amen.`),
	salveRegina: catechism(40, `Go mbeannuighthear duit, a Bhanríoghan Naomhtha, a Mháthair na Trócaire.
Go mbeannuighthear duit! Is tu ár mbeathadh, ár mísleacht, agus ár ndóchas.
Is ort-sa do sgreaduimíd, clann bhocht díbeartha Ébha.
Is chughat-sa suas a chuirimíd ár n-osna, ag caoi agus ag gol sa ghleann so na ndeór.

Iompuigh orrainn dá bhrí sin, a comairce caomh-uasal, do shúile atá lán de thruagh,
agus nuair a bheidh deire le n-ár ndíbirt, tabhair radharc dúinn ar thora do bhroinne, Íosa,
a Mhaighdean Mhuire ro-thrócuireach, ró-ghradhmhar, ró-mhilis.`),
	contrition: catechism(40, `A Thiagharna Dia atá go ró mhaith, tá cathú orm mar gheall ar mo pheacaíbh.
Maith dhom iad, agus tabhair congnamh dom chun gan iad do dhéanamh airís.`),
	virtues: catechism(40, `Gníomh Creidimh.
A Dhia na Glóire, creidim ionat-sa, agus creidim gach nídh d’á múinean an Eaglais dúinn,
mar do thuguis-si dhi an fhírinne do mhúineadh.

Gníomh Dóchais.
A Dhia na Glóire, is ort-sa atá mo sheasamh, is arat-sa atá mo mhainghin agam,
go dtabharfaidh tú grásda agus trócaire agus maitheamhnachas i m’ peacaidhe dhom ar an saoghal so
agus radharc ort féin sa tsaoghal atá le teacht.
An radharc san go dtugair dúinn, a Thiagharna. Amen

Gníomh Gradh.
A Dhia na Glóire, mo ghrádh thu! Mo ghrádh thu os cionn gach uile nidh, mar is tú amháin is maith.
Agus mo ghrádh mo chomharsa mar me féin ar do shonsa.`, 41),
	morningOffering: catechism(41, `A Dhia na Glóire, mo ghrádh thu! Do thugais saor ó’n oidhche mé agus táim buidheach díot.
Bheirim mé féin suas indiu duit idir chorp agus anam.
Go dtugaidh do ghrásda dhom mo smaointe go léir agus mo ghníomhartha go léir
do dhul chun onóra dhuit-se agus chún sochair dom anam.
Trí Íosa Críost ár dTiagharna. Amen.`),
	guardianAngel: catechism(41, `A Aingil Dé, mo ghrádh thu. Mo ghrádh Dia a chuir me mar chúram ort.
Comhairlidh me, díon me stiúraidh me, cimeád ar mo leas me, indiu agus ó indiu go dtí lá mo bháis,
agus tabhair suas dom Shlanuightheoir me an lá son.`),
	grace: catechism(41, `A Thiagharna Dia! Cuir do bheannacht orrainn féin agus ar do thabharthaisdíbh, trí Íosa Críost ár dTiagharna. Amen.`),
	graceAfter: catechism(41, `Bheirimíd buidheachas na beathadh so dhuit, a Dhia Mhuair an uile chomhacht, agus i dtaoibh do thabharthaisdí go léir;
agus beannacht Dé le h-anman na marbh, go dtugaidh Dia suaimhneas síoraidhe dhóibh. Amen.`),
	bedtime: catechism(42, `A Íosa, a Mhuire, a Ióseph, tugaim suas díbh mo chroidhe agus m’anam.

A Íosa, a Mhuire, a Ióseph, bidhidh ag cabhrughadh liom le linn mo bháis.

A Íosa, a Mhuire, a Ióseph, go dtugad suas m’anam dibh í síothcháin Dé.

Isteach i do láimh féin go nglacair mo sprid, a Thiagharna.

M’ anam go nglacair uaim, a Thiagharna Íosa.`),
	subTuum: catechism(42, `Cuirimíd sinn féin fé d’chomairce, a naomh Mháthair Dé.
Ná diúltuig d’ár n-úrnuighthe i n-am ár riachtanais acht ó’n uile bhaoghal saor sinn, a Mhaighdean ghlórmhar bheanuighthe.`)
};
