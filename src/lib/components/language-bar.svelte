<script lang="ts">
	import { languageColor, type GithubRepo } from '$lib/github';
	import { cn } from '$lib/utils.js';

	let { repo, showLabels = true, class: className }: { repo: GithubRepo; showLabels?: boolean; class?: string } =
		$props();

	const languages = $derived(repo.languages.slice(0, 5));
</script>

<div class={cn('space-y-2', className)}>
	{#if languages.length}
		<div class="flex h-2 w-full overflow-hidden rounded-full bg-muted" aria-label="Komposisi bahasa">
			{#each languages as language (language.name)}
				<span
					class="h-full min-w-1"
					style="width: {Math.max(language.percent, 2)}%; background: {language.color ?? languageColor(language.name)}"
					title="{language.name} · {language.percent}%"
				></span>
			{/each}
		</div>
		{#if showLabels}
			<div class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
				{#each languages.slice(0, 3) as language (language.name)}
					<span class="inline-flex items-center gap-1.5">
						<span
							class="size-2 rounded-full"
							style="background: {language.color ?? languageColor(language.name)}"
						></span>
						{language.name}
						<span class="text-foreground/40">{language.percent}%</span>
					</span>
				{/each}
			</div>
		{/if}
	{:else}
		<p class="text-xs text-muted-foreground">Tidak ada bahasa tercatat di GitHub.</p>
	{/if}
</div>
