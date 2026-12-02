const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { JSDOM } = require('jsdom');

function setup(asset, markup = '') {
	const dom = new JSDOM(markup, { runScripts: 'outside-only' });
	const source = readFileSync(resolve(__dirname, '../../assets', asset), 'utf8');
	dom.window.eval(source);
	return dom;
}

function createNaja(window) {
	return {
		uiHandler: new window.EventTarget(),
		snippetHandler: new window.EventTarget(),
	};
}

function emit(window, target, type, detail) {
	return target.dispatchEvent(new window.CustomEvent(type, { detail, cancelable: true }));
}

function wait(delay = 250) {
	return new Promise((resolve) => setTimeout(resolve, delay));
}

module.exports = { createNaja, emit, setup, wait };
