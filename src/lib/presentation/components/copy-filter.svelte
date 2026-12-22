<script lang="ts">
	/** "Tout" or "Erreurs seulement" on the corrected copy (0.2.3): the right items are dimmed. */
	import { m } from '../../paraglide/messages';

	let { errorsOnly = $bindable(false) }: { errorsOnly?: boolean } = $props();
</script>

<div class="filter" role="group" aria-label={m.copy_filter()}>
	<button type="button" aria-pressed={!errorsOnly} onclick={() => (errorsOnly = false)}>
		{m.copy_filter_all()}
	</button>
	<button type="button" aria-pressed={errorsOnly} onclick={() => (errorsOnly = true)}>
		{m.copy_filter_errors()}
	</button>
</div>

<style>
	.filter {
		display: inline-flex;
		gap: 3px;
		padding: 3px;
		border: 1px solid var(--border-subtle);
		border-radius: var(--r-2);
		background: var(--surface-sunken);
	}
	button {
		min-height: 2.25rem;
		padding: 0 var(--s-3);
		border: 0;
		border-radius: 4px;
		background: transparent;
		color: var(--text-secondary);
		font: inherit;
		font-size: var(--fs-label);
		font-weight: 550;
		cursor: pointer;
	}
	button:hover {
		color: var(--text-primary);
	}
	button[aria-pressed='true'] {
		background: var(--surface-raised);
		color: var(--text-primary);
		box-shadow: 0 0 0 1px var(--border-strong);
	}
</style>
