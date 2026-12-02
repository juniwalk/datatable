const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createNaja, emit, setup } = require('./helpers');

test('collapses and opens the matching detail', (t) => {
	const dom = setup('detail-action.js', `
		<button data-dt-action="details" data-dt-target="#row"></button>
		<div id="row"><div class="collapse" data-dt-action="details"></div></div>
	`);
	t.after(() => dom.window.close());

	const { window } = dom;
	const actions = [];
	window.bootstrap = {
		Collapse: {
			getOrCreateInstance: () => ({
				hide: () => actions.push('hide'),
				show: () => actions.push('show'),
			}),
		},
	};
	const naja = createNaja(window);
	new window.JuniWalk.DataTable.DetailActionExtension().initialize(naja);

	const interaction = new window.CustomEvent('interaction', {
		detail: { element: window.document.querySelector('button') },
		cancelable: true,
	});
	naja.uiHandler.dispatchEvent(interaction);

	assert.deepEqual(actions, ['hide', 'show']);
	assert.equal(interaction.defaultPrevented, true);
});

test('reveals and opens a matching snippet after update', (t) => {
	const dom = setup('detail-action.js', `
		<button data-dt-action="details" data-dt-target="#row"></button>
		<div id="row" class="d-none"><div class="collapse" data-dt-action="details"></div></div>
	`);
	t.after(() => dom.window.close());

	const { window } = dom;
	let shows = 0;
	window.bootstrap = {
		Collapse: {
			getOrCreateInstance: () => ({ hide() {}, show: () => shows++ }),
		},
	};
	const naja = createNaja(window);
	new window.JuniWalk.DataTable.DetailActionExtension().initialize(naja);

	emit(window, naja.uiHandler, 'interaction', {
		element: window.document.querySelector('button'),
	});
	const snippet = window.document.querySelector('#row');
	emit(window, naja.snippetHandler, 'afterUpdate', { snippet });

	assert.equal(snippet.classList.contains('d-none'), false);
	assert.equal(shows, 1);
});
