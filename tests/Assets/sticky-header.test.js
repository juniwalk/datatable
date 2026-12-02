const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createNaja, setup } = require('./helpers');

test('tracks the table position on initialization and scroll', (t) => {
	const dom = setup('sticky-header.js', `
		<table data-dt-sticky-header><thead class="sticky-top"></thead></table>
	`);
	t.after(() => dom.window.close());

	const { window } = dom;
	const table = window.document.querySelector('table');
	const header = window.document.querySelector('thead');
	let y = -24;
	table.getBoundingClientRect = () => ({ y });

	const naja = createNaja(window);
	new window.JuniWalk.DataTable.StickyHeaderExtension().initialize(naja);
	assert.equal(header.style.transform, 'translate3d(0px, 24px, 0px)');

	y = 8;
	window.dispatchEvent(new window.Event('scroll'));
	assert.equal(header.style.transform, '');
});
