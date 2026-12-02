const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createNaja, setup, wait } = require('./helpers');

test('submits change events and debounces repeated events', async (t) => {
	const dom = setup('auto-submit.js', `
		<div data-dt-allow-autosubmit>
			<form><input id="filter" data-dt-autosubmit="change"></form>
		</div>
	`);
	t.after(() => dom.window.close());

	const { window } = dom;
	const submitted = [];
	const naja = createNaja(window);
	naja.uiHandler.submitForm = (form) => submitted.push(form);
	window.naja = naja;

	new window.JuniWalk.DataTable.AutoSubmitExtension().initialize(naja);
	const input = window.document.querySelector('#filter');
	input.dispatchEvent(new window.Event('change'));
	await wait(100);
	input.dispatchEvent(new window.Event('change'));
	await wait();

	assert.deepEqual(submitted, [input.closest('form')]);
});

test('filters keyup keys and supports paste', async (t) => {
	const dom = setup('auto-submit.js', `
		<div data-dt-allow-autosubmit>
			<form><input id="filter" data-dt-autosubmit="keyup"></form>
		</div>
	`);
	t.after(() => dom.window.close());

	const { window } = dom;
	const submitted = [];
	const naja = createNaja(window);
	naja.uiHandler.submitForm = (form) => submitted.push(form);
	window.naja = naja;

	new window.JuniWalk.DataTable.AutoSubmitExtension().initialize(naja);
	const input = window.document.querySelector('#filter');
	input.dispatchEvent(new window.KeyboardEvent('keyup', { key: 'ArrowDown' }));
	await wait();
	assert.equal(submitted.length, 0);

	input.dispatchEvent(new window.KeyboardEvent('keyup', { key: 'a' }));
	await wait();
	input.dispatchEvent(new window.Event('paste'));
	await wait();

	assert.deepEqual(submitted, [input.closest('form'), input.closest('form')]);
});
