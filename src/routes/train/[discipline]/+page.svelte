<script lang="ts">
	import LaunchScreen from '#lib/presentation/components/launch-screen.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<!-- SvelteKit keeps this page when only the discipline changes in the address (the menu of the
	header, from Numbers to Cards): the key mounts the screen again, with the settings and the
	mode of the new address. -->
{#key data.discipline}
	<LaunchScreen discipline={data.discipline} />
{/key}
