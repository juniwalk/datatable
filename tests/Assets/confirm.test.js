const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createNaja, setup } = require('./helpers');

test('cancels rejected confirmations and skips ajax clicks', (t) => {
	const dom = setup('confirm.js', `
		<a id="confirm" data-dt-confirm="Continue?"></a>
		<a id="ajax" class="ajax" data-dt-confirm="Continue?"></a>
	`);
	t.after(() => dom.window.close());

	const { window } = dom;
	let confirmations = 0;
	window.confirm = () => {
		confirmations++;
		return false;
	};

	const naja = createNaja(window);
	new window.JuniWalk.DataTable.ConfirmExtension().initialize(naja);
	const confirm = window.document.querySelector('#confirm');
	const click = new window.MouseEvent('click', { cancelable: true });

	confirm.dispatchEvent(click);
	assert.equal(click.defaultPrevented, true);

	window.document.querySelector('#ajax').dispatchEvent(new window.MouseEvent('click', { cancelable: true }));
	assert.equal(confirmations, 1);

	const interaction = new window.CustomEvent('interaction', {
		detail: { element: confirm },
		cancelable: true,
	});
	naja.uiHandler.dispatchEvent(interaction);
	assert.equal(interaction.defaultPrevented, true);
});

test('allows accepted and unprompted interactions', (t) => {
	const dom = setup('confirm.js', '<a data-dt-confirm="Continue?"></a><a></a>');
	t.after(() => dom.window.close());

	const { window } = dom;
	window.confirm = () => true;
	const naja = createNaja(window);
	new window.JuniWalk.DataTable.ConfirmExtension().initialize(naja);

	const accepted = new window.MouseEvent('click', { cancelable: true });
	window.document.querySelector('[data-dt-confirm]').dispatchEvent(accepted);
	assert.equal(accepted.defaultPrevented, false);

	const noPrompt = new window.MouseEvent('click', { cancelable: true });
	window.document.querySelector('a:not([data-dt-confirm])').dispatchEvent(noPrompt);
	assert.equal(noPrompt.defaultPrevented, false);
});
