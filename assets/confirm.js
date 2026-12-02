/**
 * @copyright Martin Procházka (c) 2025
 * @license   MIT License
 */

var JuniWalk = JuniWalk || {};
JuniWalk.DataTable = JuniWalk.DataTable || {};

JuniWalk.DataTable.ConfirmExtension = class {
	initialize(naja) {
		naja.uiHandler.addEventListener('interaction', (event) => this.#confirm(event, event.detail.element));
		document.querySelectorAll('[data-dt-confirm]:not(.ajax)').forEach((element) => {
			element.addEventListener('click', (event) => this.#confirm(event, element));
		});
	}

	#confirm(event, element) {
		let question = element.dataset.dtConfirm ?? null;

		if (question && !window.confirm(question)) {
			event.preventDefault();
		}
	}
}

// ? Auto register the extension in Naja.js
if (typeof naja !== 'undefined') {
	naja?.registerExtension(new JuniWalk.DataTable.ConfirmExtension);
}
