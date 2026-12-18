<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="min-h-svh bg-[#050607] text-zinc-50">
	<div class="mx-auto flex max-w-7xl gap-8 px-4 py-6 sm:px-6 lg:px-8">
		<aside class="sticky top-6 hidden h-fit w-56 shrink-0 md:block">
			<p class="font-mono text-xs tracking-widest text-zinc-500">ARYV.LOC.CC</p>
			<nav class="mt-4 space-y-1 text-sm" aria-label="Navigasi aplikasi">
				<a href="/app" aria-current="page" class="block rounded-lg bg-lime-400/10 px-3 py-2 font-medium text-lime-300">
					Dashboard
				</a>
				<a href="/app" class="block rounded-lg py-1.5 pl-6 pr-3 text-[13px] text-zinc-400 transition hover:text-zinc-100">
					Notes
				</a>
				<a href="/app/projects" class="block rounded-lg px-3 py-2 text-zinc-400 transition hover:bg-white/5 hover:text-zinc-100">
					Projects
				</a>
				<span class="block cursor-not-allowed rounded-lg px-3 py-2 text-zinc-600" title="Menyusul">
					Tools lain · menyusul
				</span>
			</nav>
			<p class="mt-6 border-t border-white/10 pt-4 text-xs leading-relaxed text-zinc-600">
				Tambah tool baru sebagai route di bawah <code class="text-zinc-400">/app</code>, sidebar ini tinggal ditambah satu baris.
			</p>
		</aside>

		{@render children()}
	</div>
</div>
