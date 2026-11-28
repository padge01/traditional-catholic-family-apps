import { describe, expect, it } from 'vitest';
import { arrowOf, decideBack, isAvailable, isBackKey, isEditable, mediaControlsHidden, openModal, stopDirections } from '../../src/lib/policy.js';

describe('decideBack: one Back policy', () => {
	const base = { overlayOpen: false, playing: false, atHome: false, canGoBack: true };
	it('closes an open overlay first, even while playing and at home', () => {
		expect(decideBack({ ...base, overlayOpen: true, playing: true, atHome: true })).toBe('close-overlay');
	});
	it('then pauses reading or playing, before leaving the screen', () => {
		expect(decideBack({ ...base, playing: true })).toBe('pause');
		expect(decideBack({ ...base, playing: true, atHome: true })).toBe('pause');
	});
	it('then goes back a screen', () => {
		expect(decideBack(base)).toBe('back');
	});
	it('goes home when a screen was opened directly (nothing of ours to go back to)', () => {
		expect(decideBack({ ...base, canGoBack: false })).toBe('home');
	});
	it('with a menu bar: from the page up to the menu, from the menu to the home tab, and out only from there', () => {
		expect(decideBack({ ...base, menu: 'away' })).toBe('menu');
		expect(decideBack({ ...base, menu: 'away', atHome: true })).toBe('menu');
		expect(decideBack({ ...base, menu: 'in' })).toBe('home');
		expect(decideBack({ ...base, menu: 'in', atHome: true })).toBe('exit');
		expect(decideBack({ ...base, menu: 'away', overlayOpen: true })).toBe('close-overlay');
		expect(decideBack({ ...base, menu: 'away', playing: true })).toBe('pause');
		expect(decideBack({ ...base, menu: 'none' })).toBe('back');
	});
	it('exits only from the home screen', () => {
		expect(decideBack({ ...base, atHome: true })).toBe('exit');
		expect(decideBack({ ...base, atHome: true, canGoBack: false })).toBe('exit');
	});
});

describe('keys', () => {
	it('maps the D-pad', () => {
		expect(arrowOf('ArrowUp')).toBe('up');
		expect(arrowOf('ArrowRight')).toBe('right');
		expect(arrowOf('Enter')).toBeNull();
	});
	it('knows every Back key', () => {
		for (const k of ['Escape', 'Backspace', 'GoBack', 'BrowserBack']) expect(isBackKey(k)).toBe(true);
		expect(isBackKey('Enter')).toBe(false);
	});
	it('leaves typing alone', () => {
		document.body.innerHTML = '<input id="t"><input id="b" type="button"><textarea id="a"></textarea><button id="x"></button>';
		expect(isEditable(document.getElementById('t'))).toBe(true);
		expect(isEditable(document.getElementById('a'))).toBe(true);
		expect(isEditable(document.getElementById('b'))).toBe(false);
		expect(isEditable(document.getElementById('x'))).toBe(false);
	});
});

describe('stopDirections', () => {
	it('turns shorthands into directions', () => {
		expect(stopDirections('row')).toEqual(['left', 'right']);
		expect(stopDirections('column')).toEqual(['up', 'down']);
		expect(stopDirections('all')).toHaveLength(4);
		expect(stopDirections(['up'])).toEqual(['up']);
		expect(stopDirections(undefined)).toBeUndefined();
	});
});

describe('isAvailable: only what can be seen takes focus', () => {
	it('skips inert, hidden and aria-hidden content', () => {
		document.body.innerHTML = `
			<button id="ok">ok</button>
			<div inert><button id="inert">x</button></div>
			<div hidden><button id="hidden">x</button></div>
			<div aria-hidden="true"><button id="aria">x</button></div>`;
		const $ = (id: string) => document.getElementById(id)!;
		// jsdom has no layout; pretend every element is rendered.
		for (const el of document.querySelectorAll('button')) (el as HTMLElement).checkVisibility = () => true;
		expect(isAvailable($('ok'))).toBe(true);
		expect(isAvailable($('inert'))).toBe(false);
		expect(isAvailable($('hidden'))).toBe(false);
		expect(isAvailable($('aria'))).toBe(false);
	});

	it('skips everything behind an open modal dialog', () => {
		document.body.innerHTML = `<button id="behind">x</button><dialog open data-tv-modal="true"><button id="inside">y</button></dialog>`;
		for (const el of document.querySelectorAll('button')) (el as HTMLElement).checkVisibility = () => true;
		expect(openModal(document)).not.toBeNull();
		expect(isAvailable(document.getElementById('behind')!)).toBe(false);
		expect(isAvailable(document.getElementById('inside')!)).toBe(true);
	});

	it('skips media-chrome controls while they are auto-hidden during playback', () => {
		document.body.innerHTML = `<media-controller id="mc" userinactive><button id="play">play</button><button id="keep" noautohide>keep</button></media-controller>`;
		for (const el of document.querySelectorAll('button')) (el as HTMLElement).checkVisibility = () => true;
		const mc = document.getElementById('mc')!;
		expect(mediaControlsHidden(mc)).toBe(true);
		expect(isAvailable(document.getElementById('play')!)).toBe(false);
		expect(isAvailable(document.getElementById('keep')!)).toBe(true);
		mc.setAttribute('mediapaused', '');
		expect(isAvailable(document.getElementById('play')!)).toBe(true); // paused: controls stay up
	});
});
