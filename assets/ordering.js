/**
 * @copyright Martin Procházka (c) 2025
 * @license   MIT License
 */

var JuniWalk = JuniWalk || {};
JuniWalk.DataTable = JuniWalk.DataTable || {};

/**
 * @see https://github.com/SortableJS/Sortable
 */
JuniWalk.DataTable.OrderingExtension = class {
	#selectorTable = '[data-dt-allow-ordering] tbody';
	#order = [];

	initialize(naja) {
		if (typeof Sortable !== 'function') {
			console.log('Missing SortableJS component');
			return;
		}

		naja.snippetHandler.addEventListener('afterUpdate', (event) => this.#attach(event.detail.snippet));
		this.#attach(document);
	}

	#attach(snippet) {
		snippet.querySelectorAll(this.#selectorTable)
			.forEach((element) => {
				let sortable = Sortable.create(element, {
					handle: '[data-dt-sort]',
					draggable: 'tr[data-id]',
					ghostClass: 'table-info',
					direction: 'vertical',
					animation: 150,

					onStart: (event) => this.#beforeOrder(event, sortable),
					onSort: (event) => this.#afterOrder(event, sortable),
				});
			});
	}

	#beforeOrder(event, sortable) {
		let table = event.from.closest('[data-dt-table]');
		table.querySelectorAll('.collapse.show').forEach((element) => {
			bootstrap.Collapse.getOrCreateInstance(element).hide();
		});

		this.#order = sortable.toArray();
	}

	#afterOrder(event, sortable) {
		let order = sortable.toArray();
		let delta = {};

		this.#order.forEach((id, index) => {
			// ? Workaround for issue #2456 in SortableJS/Sortable
			// ? @see https://github.com/SortableJS/Sortable/issues/2456
			if (order[index] === undefined) {
				return;
			}

			let value = order.indexOf(id) - index;

			if (value === 0) {
				return;
			}

			delta[id] = value;
		});

		if (!Object.keys(delta).length) {
			return;
		}

		this.#submit(event, delta);
	}

	#submit(event, delta) {
		let name = event.from.closest('[data-dt-table]').dataset.dtTable;
		let url = event.from.dataset.dtSignalOrdering;

		naja.makeRequest('GET', url, {[name+'-delta']: delta});
	}
}

// ? Auto register the extension in Naja.js
if (typeof naja !== 'undefined') {
	naja?.registerExtension(new JuniWalk.DataTable.OrderingExtension);
}
