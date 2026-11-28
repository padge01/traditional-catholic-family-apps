import { getJesseView } from './jesseTree.js';
import type { OremusDay } from './ordo.js';

export type SeasonalNavId = 'jesse' | 'stations';

export interface SeasonalNav {
	id: SeasonalNavId;
	href: '/jesse-tree' | '/stations';
	label: string;
	season: string;
}

export interface MonthDevotion {
	month: number; // 1..12
	monthName: string;
	title: string;
	shortTitle: string;
	blurb: string;
	aspirationEn: string;
	aspirationLa: string;
}

/**
 * The twelve traditional Catholic monthly devotions across the liturgical year.
 */
export const MONTH_DEVOTIONS: MonthDevotion[] = [
	{
		month: 1,
		monthName: 'January',
		title: 'Month of the Holy Name of Jesus',
		shortTitle: 'Holy Name of Jesus',
		blurb: 'We bow our heads with love whenever we hear the sweet Name of Jesus.',
		aspirationEn: 'Blessed be the Name of Jesus!',
		aspirationLa: 'Sit nomen Dómini benedíctum!'
	},
	{
		month: 2,
		monthName: 'February',
		title: 'Month of the Holy Family',
		shortTitle: 'The Holy Family',
		blurb: 'Jesus, Mary, and Joseph teach us how to love, help, and obey at home.',
		aspirationEn: 'Jesus, Mary, and Joseph, bless our family.',
		aspirationLa: 'Jesu, María, Joseph, benedícite familiam nostram.'
	},
	{
		month: 3,
		monthName: 'March',
		title: 'Month of St. Joseph',
		shortTitle: 'St. Joseph',
		blurb: 'We ask strong, quiet St. Joseph to guard our home and teach us cheerful work.',
		aspirationEn: 'St. Joseph, protector of the Holy Family, pray for us.',
		aspirationLa: 'Sancte Joseph, ora pro nobis.'
	},
	{
		month: 4,
		monthName: 'April',
		title: 'Month of the Blessed Sacrament',
		shortTitle: 'The Blessed Sacrament',
		blurb: 'Jesus waits for us in the golden tabernacle with a heart full of love.',
		aspirationEn: 'O Sacrament most holy, O Sacrament divine!',
		aspirationLa: 'Laudétur et adorétur Sanctíssimum Sacraméntum!'
	},
	{
		month: 5,
		monthName: 'May',
		title: 'Month of the Blessed Virgin Mary',
		shortTitle: 'Our Lady',
		blurb: 'We bring flowers and extra Hail Marys to crown Mama Mary, Queen of the May.',
		aspirationEn: 'O Mary, conceived without sin, pray for us who have recourse to thee.',
		aspirationLa: 'O María, sine labe concepta, ora pro nobis.'
	},
	{
		month: 6,
		monthName: 'June',
		title: 'Month of the Sacred Heart of Jesus',
		shortTitle: 'The Sacred Heart',
		blurb: 'Jesus’s gentle Heart burns with love for every child in the whole world.',
		aspirationEn: 'Jesus, meek and humble of heart, make our hearts like unto Thine.',
		aspirationLa: 'Jesu, mitis et húmilis corde, fac cor nostrum secúndum Cor tuum.'
	},
	{
		month: 7,
		monthName: 'July',
		title: 'Month of the Precious Blood',
		shortTitle: 'The Precious Blood',
		blurb: 'We thank Jesus for giving everything out of love to bring us safely to heaven.',
		aspirationEn: 'Blessed be the Precious Blood of Jesus!',
		aspirationLa: 'Benedíctus Sanguis pretiosíssimus Jesu Christi!'
	},
	{
		month: 8,
		monthName: 'August',
		title: 'Month of the Immaculate Heart of Mary',
		shortTitle: 'The Immaculate Heart',
		blurb: 'Mary kept all of Jesus’s words in her pure heart and leads us straight to Him.',
		aspirationEn: 'Sweet Heart of Mary, be our salvation!',
		aspirationLa: 'Cor dulcíssimum Maríæ, esto salus nostra!'
	},
	{
		month: 9,
		monthName: 'September',
		title: 'Month of the Seven Sorrows of Mary',
		shortTitle: 'Our Lady of Sorrows',
		blurb: 'Our Lady stood bravely beside Jesus and comforts us whenever we are sad.',
		aspirationEn: 'Our Lady of Sorrows, pray for us.',
		aspirationLa: 'Mater Dolorum, ora pro nobis.'
	},
	{
		month: 10,
		monthName: 'October',
		title: 'Month of the Holy Rosary',
		shortTitle: 'The Holy Rosary',
		blurb: 'Each bead of the Rosary is a rose we hand to Our Lady as we walk with Jesus.',
		aspirationEn: 'Queen of the Most Holy Rosary, pray for us.',
		aspirationLa: 'Regína sacratíssimi Rosárii, ora pro nobis.'
	},
	{
		month: 11,
		monthName: 'November',
		title: 'Month of the Holy Souls',
		shortTitle: 'The Holy Souls',
		blurb: 'We remember our loved ones who have gone before us and pray that God brings them home to heaven.',
		aspirationEn: 'Eternal rest grant unto them, O Lord, and let perpetual light shine upon them.',
		aspirationLa: 'Réquiem ætérnam dona eis, Dómine, et lux perpétua lúceat eis.'
	},
	{
		month: 12,
		monthName: 'December',
		title: 'Month of the Immaculate Conception',
		shortTitle: 'Immaculate Conception',
		blurb: 'We wait with Mary, full of grace, to welcome Baby Jesus on Christmas morning.',
		aspirationEn: 'Come, Lord Jesus!',
		aspirationLa: 'Veni, Dómine Jesu!'
	}
];

export interface WeekdayDevotion {
	weekday: number; // 0 = Sun .. 6 = Sat
	dayName: string;
	title: string;
	blurb: string;
	aspirationEn: string;
	aspirationLa: string;
	prayerHref?: string;
	prayerLabel?: string;
}

/**
 * The seven traditional Catholic day-of-the-week devotions (plus automatic First Friday & First Saturday).
 */
export const WEEKDAY_DEVOTIONS: WeekdayDevotion[] = [
	{
		weekday: 0,
		dayName: 'Sunday',
		title: 'The Most Holy Trinity',
		blurb: 'The Lord’s Day of joy, rest, and worship of God the Father, Son, and Holy Ghost.',
		aspirationEn: 'Glory be to the Father, and to the Son, and to the Holy Ghost.',
		aspirationLa: 'Glória Patri, et Fílio, et Spirítui Sancto.'
	},
	{
		weekday: 1,
		dayName: 'Monday',
		title: 'The Holy Ghost & Holy Souls',
		blurb: 'We ask the Holy Ghost for light and remember all the souls waiting for heaven.',
		aspirationEn: 'Come, Holy Ghost, fill the hearts of Thy faithful!',
		aspirationLa: 'Veni, Sancte Spíritus, reple tuórum corda fidélium!'
	},
	{
		weekday: 2,
		dayName: 'Tuesday',
		title: 'The Holy Angels',
		blurb: 'We walk hand-in-hand with our Guardian Angel and St. Michael the Archangel.',
		aspirationEn: 'Angel of God, my guardian dear, ever this day be at my side.',
		aspirationLa: 'Ángele Dei, qui custos es mei, hódie illúmina, custódi, rege et gubérna.',
		prayerHref: '/prayers?id=guardian-angel',
		prayerLabel: 'Guardian Angel Prayer'
	},
	{
		weekday: 3,
		dayName: 'Wednesday',
		title: 'St. Joseph',
		blurb: 'Quiet, strong St. Joseph guards our home and teaches us cheerful, faithful work.',
		aspirationEn: 'St. Joseph, protector of the Holy Family, pray for us!',
		aspirationLa: 'Sancte Joseph, custos Sacræ Famíliæ, ora pro nobis!'
	},
	{
		weekday: 4,
		dayName: 'Thursday',
		title: 'The Most Blessed Sacrament',
		blurb: 'We thank Jesus for giving Himself to us in the Holy Eucharist at the Last Supper.',
		aspirationEn: 'O Sacrament most holy, O Sacrament divine, all praise and all thanksgiving be every moment Thine!',
		aspirationLa: 'Laudétur et adorétur Sanctíssimum Sacraméntum!'
	},
	{
		weekday: 5,
		dayName: 'Friday',
		title: 'The Sacred Heart & Passion',
		blurb: 'We remember Jesus’s great love on the Cross and offer Him small sacrifices today.',
		aspirationEn: 'Jesus, meek and humble of heart, make our hearts like unto Thine.',
		aspirationLa: 'Jesu, mitis et húmilis corde, fac cor nostrum secúndum Cor tuum.',
		prayerHref: '/stations',
		prayerLabel: 'Stations of the Cross'
	},
	{
		weekday: 6,
		dayName: 'Saturday',
		title: 'Our Lady',
		blurb: 'Saturday belongs to the Blessed Virgin Mary—we bring her our Rosary and trust her motherly care.',
		aspirationEn: 'Sweet Heart of Mary, be our salvation!',
		aspirationLa: 'Cor dulcíssimum Maríæ, esto salus nostra!',
		prayerHref: '/prayers?id=salve-regina',
		prayerLabel: 'Salve Regina'
	}
];

export function weekdayDevotionFor(isoDate: string): WeekdayDevotion & { special?: 'First Friday' | 'First Saturday' } {
	const dt = new Date(`${isoDate}T12:00:00Z`);
	const wd = dt.getUTCDay();
	const dayNum = dt.getUTCDate();
	const base = WEEKDAY_DEVOTIONS[wd] ?? WEEKDAY_DEVOTIONS[0];
	if (wd === 5 && dayNum <= 7) {
		return {
			...base,
			title: 'First Friday · Sacred Heart of Jesus',
			special: 'First Friday'
		};
	}
	if (wd === 6 && dayNum <= 7) {
		return {
			...base,
			title: 'First Saturday · Immaculate Heart of Mary',
			special: 'First Saturday'
		};
	}
	return base;
}

export function monthDevotionFor(isoDate: string): MonthDevotion {
	const m = Number(isoDate.slice(5, 7));
	return MONTH_DEVOTIONS[m - 1] ?? MONTH_DEVOTIONS[0];
}

export function isLentSeason(seasonCode: string): boolean {
	const s = (seasonCode || '').toLowerCase();
	return s.includes('quadrages') || s.includes('lent') || s.includes('passion') || s.includes('passio');
}

export function isEasterSeason(seasonCode: string): boolean {
	const s = (seasonCode || '').toLowerCase();
	return s.includes('pasch') || s.includes('easter') || s.includes('ascension') || s.includes('pentecost');
}

/**
 * The active seasonal navigation tab for a given liturgical day:
 * - Nov 20 – Jan 6 (Advent & Christmastide): Jesse Tree
 * - Ash Wednesday – Holy Saturday (Lent & Passiontide): Stations of the Cross
 * - Rest of the year: null (clean 4-tab navigation; both seasonal devotions stay reachable from Calendar).
 */
export function seasonalNavFor(day: Pick<OremusDay, 'date' | 'seasonCode'>): SeasonalNav | null {
	if (getJesseView(day.date).showOnToday) {
		return { id: 'jesse', href: '/jesse-tree', label: 'Jesse Tree', season: 'Advent' };
	}
	if (isLentSeason(day.seasonCode)) {
		return { id: 'stations', href: '/stations', label: 'Stations', season: 'Lent' };
	}
	return null;
}
