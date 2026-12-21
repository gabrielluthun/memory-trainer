<script lang="ts">
	/** Choice of a preparation pause: 0, 5, 10 or 20 s (RG25, mock-up 02). */
	let {
		label,
		valueMs,
		onchange
	}: { label: string; valueMs: number; onchange: (valueMs: number) => void } = $props();

	const durations = [0, 5_000, 10_000, 20_000];
	const id = $props.id();
</script>

<div class="picker">
	<span id="{id}-label" class="label">{label}</span>
	<div class="choices" role="radiogroup" aria-labelledby="{id}-label">
		{#each durations as duration (duration)}
			<button
				type="button"
				role="radio"
				aria-checked={duration === valueMs}
				class:selected={duration === valueMs}
				onclick={() => onchange(duration)}
			>
				{duration / 1_000} s
			</button>
		{/each}
	</div>
</div>

<style>
	.label {
		display: block;
		margin-bottom: var(--s-1);
		color: var(--text-muted);
		font-size: var(--fs-caption);
	}
	/* A segmented control, as the choice of the mode (prototype). */
	.choices {
		display: flex;
		flex-wrap: wrap;
		gap: 3px;
		padding: 3px;
		border: 1px solid var(--border-subtle);
		border-radius: var(--r-2);
		background: var(--surface-sunken);
	}
	button {
		min-width: 3.25rem;
		min-height: 2.5rem;
		padding: 0 var(--s-3);
		border: 0;
		border-radius: 4px;
		background: transparent;
		color: var(--text-secondary);
		font-size: var(--fs-label);
		font-weight: 550;
		cursor: pointer;
	}
	button:hover {
		color: var(--text-primary);
	}
	button.selected {
		background: var(--surface-raised);
		color: var(--text-primary);
		box-shadow: 0 0 0 1px var(--border-strong);
	}
</style>
