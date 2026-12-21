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
		margin-bottom: var(--s-2);
		font-weight: 600;
	}
	.choices {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s-2);
	}
	button {
		min-width: 4.75rem;
		min-height: 3rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-2);
		background: var(--surface-raised);
		color: var(--text-secondary);
		font-family: var(--font-mono);
		font-weight: 500;
		font-size: 1rem;
		cursor: pointer;
	}
	button.selected {
		border-color: var(--accent);
		background: var(--accent-wash);
		box-shadow: inset 0 0 0 1px var(--accent);
		color: var(--accent);
	}
</style>
