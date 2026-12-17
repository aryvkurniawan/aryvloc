<script lang="ts">
	import { onMount } from 'svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import HelloWorldCanvas from '$lib/components/hello-world-canvas.svelte';
	import OrbitIcon from '@lucide/svelte/icons/orbit';
	import Move3dIcon from '@lucide/svelte/icons/move-3d';

	let mounted = $state(false);
	let ready = $state(false);

	onMount(() => {
		mounted = true;
	});
</script>

<svelte:head>
	<title>aryv.loc.cc — Hello World!</title>
	<meta name="robots" content="noindex,nofollow" />
	<meta
		name="description"
		content="Hello World! dalam 3D dengan Threlte dan Three.js di SvelteKit."
	/>
</svelte:head>

<main class="relative min-h-svh overflow-hidden bg-[#050607] text-zinc-50">
	<div
		aria-hidden="true"
		class="pointer-events-none absolute inset-0"
		style="background: radial-gradient(720px 360px at 50% 38%, rgba(163,230,53,.13), transparent 68%), radial-gradient(560px 280px at 78% 72%, rgba(20,184,166,.10), transparent 70%)"
	></div>

	<header class="pointer-events-none absolute inset-x-0 top-0 z-10">
		<div class="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
			<Badge variant="outline" class="pointer-events-auto bg-background/60 font-mono font-normal backdrop-blur">
				<Move3dIcon data-icon="inline-start" />
				Threlte · Three.js · SvelteKit
			</Badge>
			<Badge variant="secondary" class="pointer-events-auto hidden font-mono font-normal sm:inline-flex">
				aryv.loc.cc
			</Badge>
		</div>
	</header>

	<h1 class="sr-only">Hello World!</h1>

	<div class="absolute inset-0" role="img" aria-label="Teks tiga dimensi Hello World!">
		<div
			aria-hidden="true"
			class="absolute inset-0 grid place-items-center px-6 transition-opacity duration-700"
			class:opacity-0={ready}
		>
			<p class="text-center text-5xl font-semibold tracking-tight text-lime-300 sm:text-7xl">
				Hello World!
			</p>
		</div>

		{#if mounted}
			<HelloWorldCanvas onReady={() => (ready = true)} />
		{/if}
	</div>

	<footer class="pointer-events-none absolute inset-x-0 bottom-0 z-10">
		<div class="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-sm text-zinc-400 sm:flex-row sm:px-6 lg:px-8">
			<p class="inline-flex items-center gap-2">
				<OrbitIcon class="size-4 text-lime-300" />
				Drag untuk memutar, scroll atau cubit untuk zoom.
			</p>
			<div class="pointer-events-auto flex items-center gap-2">
				<Button
					variant="outline"
					size="sm"
					class="bg-background/60 backdrop-blur"
					onclick={() => window.location.reload()}
				>
					Muat ulang adegan
				</Button>
				<Button variant="secondary" size="sm" class="bg-background/60 backdrop-blur" href="/app">App</Button>
			</div>
		</div>
	</footer>
</main>
