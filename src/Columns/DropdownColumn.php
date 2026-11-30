<?php declare(strict_types=1);

/**
 * @copyright Martin Procházka (c) 2025
 * @license   MIT License
 */

namespace JuniWalk\DataTable\Columns;

use BackedEnum;
use Closure;
use JuniWalk\DataTable\Columns\Interfaces\Filterable;
use JuniWalk\DataTable\Columns\Interfaces\Hideable;
use JuniWalk\DataTable\Columns\Interfaces\Sortable;
use JuniWalk\DataTable\Columns\Traits\Filters;
use JuniWalk\DataTable\Columns\Traits\Hiding;
use JuniWalk\DataTable\Columns\Traits\Sorting;
use JuniWalk\DataTable\Actions\DropdownAction;
use JuniWalk\DataTable\Enums\Align;
use JuniWalk\DataTable\Exceptions\FieldInvalidException;
use JuniWalk\DataTable\Exceptions\InvalidStateException;
use JuniWalk\DataTable\Interfaces\CallbackRenderable;
use JuniWalk\DataTable\Row;
use JuniWalk\DataTable\Table;
use JuniWalk\DataTable\Tools\Option;
use JuniWalk\DataTable\Traits\LinkArguments;
use JuniWalk\DataTable\Traits\RendererCallback;
use Nette\ComponentModel\IContainer;
use Nette\Utils\Html;

use function array_merge;
use function call_user_func;

class DropdownColumn extends AbstractColumn implements Sortable, Filterable, Hideable, CallbackRenderable
{
	use Sorting, Filters, Hiding;
	use RendererCallback;
	use LinkArguments;

	protected Align $align = Align::Right;
	protected DropdownAction $dropdown;
	protected Closure $optionFactory;
	protected Closure $actionCallback;

	protected bool $isAjaxEnabled = false;
	protected bool $isDisabled = false;

	/** @var mixed[] */
	protected array $items = [];


	/**
	 * @param mixed[] $items
	 */
	public function setItems(array $items): static
	{
		$this->items = $items;
		return $this;
	}


	public function setOptionFactory(Closure $optionFactory): static
	{
		$this->optionFactory = $optionFactory;
		return $this;
	}


	public function setActionCallback(Closure $actionCallback): static
	{
		$this->actionCallback = $actionCallback;
		return $this;
	}


	public function setAjaxEnabled(bool $ajaxEnabled = true): static
	{
		$this->isAjaxEnabled = $ajaxEnabled;
		return $this;
	}


	public function setDisabled(bool $disabled = true): static
	{
		$this->isDisabled = $disabled;
		return $this;
	}


	/**
	 * @throws FieldInvalidException
	 */
	public function render(Row $row): void
	{
		$value = $this->formatValue($row);

		if ($this->hasRenderer() === true && $value->offsetExists(0)) {
			$button = $this->callbackRender($row, $value[0]);
			$button = $button?->offsetGet(0);

			if (!$button instanceof Html || $button->getName() !== 'button') {
				throw new FieldInvalidException('Renderer must return a button element.');
			}

			// ? Make sure required data-bs-toggle and class are set for the dropdown button
			$button->data('bs-toggle', 'dropdown');
			$button->addClass('dropdown-toggle');

			// ? Replace the dropdown button with new one
			$value->insert(0, $button, true);
		}

		echo $value;
	}


	protected function formatValue(Row $row): Html
	{
		$value = $row->getValue($this);

		// ? Allow empty values to not throw an exception
		if ($value === null || $value === '') {
			return Html::el();
		}

		$option = $this->createOption($value);

		if ($this->isDisabled) {
			return $option->createBadge();
		}

		$this->dropdown->setLabel($option->label)
			->setIcon($option->icon)
			->setAttribute('class', 'btn btn-xs')
			->addAttribute('class', $option->color?->for('btn'));

		foreach ($this->dropdown->getActions() as $action) {
			$action->removeAttribute('class', 'active');

			if ($this->dropdown->getLabel() === $action->getLabel()) {
				$action->addAttribute('class', 'active');
			}
		}

		return $this->dropdown->createButton($row);
	}


	/**
	 * @throws InvalidStateException
	 */
	protected function createActions(Table $table): void
	{
		if (!$name = $this->getName()) {
			throw InvalidStateException::notAttached($this);
		}

		$this->dropdown = $table->addActionDropdown($name, '')
			->setAlign($this->align);

		foreach ($this->items as $item) {
			$option = $this->createOption($item);
			$arguments = array_merge($this->args, [
				'value' => $option->value,
			]);

			$action = $this->dropdown->addActionLink((string) $option->value, $option->label)
				->setLink($this->dest ?? $name.'!', $arguments)
				->setIcon($option->icon, color: $option->color);

			if ($this->actionCallback ?? false) {
				$action->setAllowCondition(function($item) use ($option) {
					return call_user_func($this->actionCallback, $option, $item);
				});
			}

			if ($this->isAjaxEnabled) {
				$action->addAttribute('class', 'ajax');
			}
		}

		$table->allowRowAction($name, static fn() => false);
	}


	/**
	 * @throws InvalidStateException
	 */
	protected function createOption(mixed $item): Option
	{
		if (!isset($this->optionFactory) && !$item instanceof BackedEnum) {
			throw InvalidStateException::callbackMissing($this, 'optionFactory');
		}

		return call_user_func(
			$this->optionFactory ?? static fn($x) => Option::fromEnum($x),
			$item,
		);
	}


	protected function validateParent(IContainer $parent): void
	{
		$this->monitor(Table::class, function(Table $table) {
			$table->when('render', fn() => $this->createActions($table));
		});

		parent::validateParent($parent);

		$this->onAnchor[] = function() {
			$this->lookup(Table::class);
		};
	}
}
