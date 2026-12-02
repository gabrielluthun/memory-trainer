<script lang="ts">
	import type { DisciplineLook } from '../disciplines';

	let { look }: { look: DisciplineLook } = $props();
</script>

<!-- A band running over the card of a discipline; decorative, the card carries the same name. -->
<div class="band" style:background={look.bandColor} style:color={look.bandInk} aria-hidden="true">
	<div class="track">
		<span>{look.ticker()}</span>
		<span>{look.ticker()}</span>
	</div>
</div>

<style>
	.band {
		overflow: hidden;
		padding: 0.35rem 0;
		font-family: var(--font-digits);
		font-size: 0.8rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		white-space: nowrap;
	}
	.track {
		display: flex;
		width: max-content;
		animation: run 40s linear infinite;
	}
	.track span {
		padding-right: 1.5rem;
	}
	/* Nothing runs for those who reduce animations; the start of the text stays readable. */
	@media (prefers-reduced-motion: reduce) {
		.track {
			animation: none;
		}
	}
	@keyframes run {
		to {
			transform: translateX(-50%);
		}
	}
</style>
