<script lang="ts">
	/**
	 * A strip of groups sliding under a fixed frame (wireframes, mock-up 04): the group in the frame
	 * is the current one; its neighbours stay discreet (0.2.3): 32 % for the nearest, 20 % beyond.
	 */
	import type { Snippet } from 'svelte';
	import {
		patternSize,
		splitGroup,
		type DisplayPattern
	} from '../../domain/navigation/display-pattern';
	import { m } from '../../paraglide/messages';

	// Written as a value: a space between two tags would be collapsed by the template.
	const space = ' ';

	let {
		items,
		pattern,
		groupIndex,
		item,
		describe = (group) => group.join(' '),
		itemWidth = '1ch',
		itemGap
	}: {
		items: unknown[];
		pattern: DisplayPattern;
		groupIndex: number;
		/** Renders one item (a digit, a card). */
		item: Snippet<[unknown]>;
		/** What a screen reader hears for a group; the digits one by one by default. */
		describe?: (group: unknown[]) => string;
		/** Width of one item; with `itemGap` the items are laid out as boxes, not as text. */
		itemWidth?: string;
		itemGap?: string;
	} = $props();

	// Each group is cut as the display pattern says: "2 3" shows "42 791" (RG11).
	const groupSize = $derived(patternSize(pattern));
	const groups = $derived(
		Array.from({ length: Math.ceil(items.length / groupSize) }, (_, index) =>
			splitGroup(items.slice(index * groupSize, (index + 1) * groupSize), pattern)
		)
	);
	// Items shown in the widest group; as text, the spaces between subgroups count too.
	const width = $derived(itemGap ? groupSize : groupSize + pattern.length - 1);
</script>

<div
	class="carousel"
	class:boxes={itemGap !== undefined}
	style:--size={width}
	style:--index={groupIndex}
	style:--item={itemWidth}
	style:--item-gap={itemGap ?? '0px'}
>
	<div class="frame" aria-hidden="true"></div>
	<ol class="track" aria-hidden="true">
		{#each groups as group, index (index)}
			<li class:current={index === groupIndex} class:near={Math.abs(index - groupIndex) === 1}>
				{#each group as subgroup, position (position)}
					{#if position > 0}{space}{/if}<span class="subgroup">
						{#each subgroup as one, place (place)}{@render item(one)}{/each}
					</span>
				{/each}
			</li>
		{/each}
	</ol>
	<p class="visually-hidden" aria-live="polite">
		{m.trial_group_announcement({
			number: groupIndex + 1,
			digits: describe(groups[groupIndex]?.flat() ?? [])
		})}
	</p>
</div>

<style>
	.carousel {
		/* Width of one group: its digits plus some air, in the digit font. */
		--group: calc(var(--size) * var(--item) + (var(--size) - 1) * var(--item-gap) + 1.2ch);
		--gap: 0.6ch;
		position: relative;
		overflow: hidden;
		padding: 2.5rem 0;
		font-family: var(--font-mono);
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		font-size: clamp(3.5rem, 9vw, 7rem);
		line-height: 1;
		mask-image: linear-gradient(90deg, transparent, #000 25%, #000 75%, transparent);
	}
	.frame {
		position: absolute;
		top: 50%;
		left: 50%;
		width: var(--group);
		height: 1.7em;
		transform: translate(-50%, -50%);
		border: var(--frame-stroke) solid var(--text-primary);
		/* Rounded as the frame of the prototype. */
		border-radius: 0.16em;
	}
	.track {
		position: relative;
		display: flex;
		gap: var(--gap);
		margin: 0;
		padding: 0;
		list-style: none;
		/* Starts at the centre of the carousel, then slides so the current group sits under the frame. */
		margin-left: 50%;
		transform: translateX(calc(var(--group) / -2 - var(--index) * (var(--group) + var(--gap))));
		width: max-content;
		transition: transform var(--t-fast) var(--ease-snap);
	}
	.track li {
		flex: 0 0 var(--group);
		text-align: center;
		letter-spacing: var(--digit-tracking);
		white-space: pre;
		color: var(--text-primary);
		opacity: 0.2;
		transition: opacity var(--t-fast) var(--ease-snap);
	}
	.track li.near {
		opacity: 0.32;
	}
	.track li.current {
		opacity: 1;
	}
	.subgroup {
		display: contents;
	}
	/* Boxes (cards): laid out side by side, the neighbours dimmed. */
	.boxes .track li {
		display: flex;
		justify-content: center;
		gap: var(--item-gap);
	}
</style>
