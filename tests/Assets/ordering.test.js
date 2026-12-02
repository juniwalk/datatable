const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createNaja, setup } = require('./helpers');

test('hides expanded details and submits the item order delta', (t) => {
	const dom = setup('ordering.js', `
		<div data-dt-table="users">
			<table data-dt-allow-ordering>
				<tbody data-dt-signal-ordering="/ordering">
					<tr data-id="1"></tr><tr data-id="2"></tr><tr data-id="3"></tr>
				</tbody>
			</table>
			<div class="collapse show"></div>
		</div>
	`);
	t.after(() => dom.window.close());

	const { window } = dom;
	const calls = [];
	const requests = [];
	let ids = ['1', '2', '3'];
	function Sortable() {}
	Sortable.create = (element, options) => {
		const sortable = { toArray: () => ids };
		calls.push({ element, options, sortable });
		return sortable;
	};
	window.Sortable = Sortable;
	window.bootstrap = {
		Collapse: {
			getOrCreateInstance: () => ({ hide: () => requests.push('collapse hidden') }),
		},
	};
	const naja = createNaja(window);
	naja.makeRequest = (...args) => requests.push(args);
	window.naja = naja;

	new window.JuniWalk.DataTable.OrderingExtension().initialize(naja);
	assert.equal(calls.length, 1);
	const { element, options } = calls[0];

	options.onStart({ from: element });
	assert.equal(requests[0], 'collapse hidden');

	ids = ['2', '1', '3'];
	options.onSort({ from: element });
	assert.deepEqual(JSON.parse(JSON.stringify(requests[1])), [
		'GET',
		'/ordering',
		{ 'users-delta': { '1': 1, '2': -1 } },
	]);

	options.onStart({ from: element });
	const requestsBeforeUnchangedOrder = requests.length;
	options.onSort({ from: element });
	assert.equal(requests.length, requestsBeforeUnchangedOrder);
});

test('skips initialization when SortableJS is unavailable', (t) => {
	const dom = setup('ordering.js');
	t.after(() => dom.window.close());

	const { window } = dom;
	const naja = createNaja(window);
	let message;
	window.console.log = (value) => {
		message = value;
	};

	new window.JuniWalk.DataTable.OrderingExtension().initialize(naja);
	assert.equal(message, 'Missing SortableJS component');
});
