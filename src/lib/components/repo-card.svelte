<script lang="ts">
	import ArrowUpRightIcon from '@lucide/svelte/icons/arrow-up-right';
	import CalendarIcon from '@lucide/svelte/icons/calendar';
	import GitForkIcon from '@lucide/svelte/icons/git-fork';
	import GlobeIcon from '@lucide/svelte/icons/globe';
	import LockIcon from '@lucide/svelte/icons/lock';
	import LockOpenIcon from '@lucide/svelte/icons/lock-open';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import LanguageBar from '$lib/components/language-bar.svelte';
	import {
		formatDate,
		repoSummary,
		sourceLabel,
		visibilityLabel,
		type GithubRepo
	} from '$lib/github';
	import { cn } from '$lib/utils.js';

	let {
		repo,
		featured = false,
		onSelect
	}: { repo: GithubRepo; featured?: boolean; onSelect: (repo: GithubRepo) => void } = $props();
</script>

<Card.Root class={cn('group h-full transition-colors hover:border-foreground/25', featured && 'bg-card/80')}>
	<Card.Header class="gap-3">
		<div class="flex flex-wrap items-center gap-1.5">
			<Badge variant={repo.source === 'jengkeran' ? 'default' : 'secondary'}>
				{sourceLabel(repo)}
			</Badge>
			<Badge variant="outline">
				{#if repo.visibility === 'private'}
					<LockIcon data-icon="inline-start" />
				{:else}
					<LockOpenIcon data-icon="inline-start" />
				{/if}
				{visibilityLabel(repo)}
			</Badge>
			{#if repo.isFork}
				<Badge variant="outline">
					<GitForkIcon data-icon="inline-start" />Fork
				</Badge>
			{:else}
				<Badge variant="ghost">Source</Badge>
			{/if}
			{#if repo.isEmpty}
				<Badge variant="destructive">Kosong</Badge>
			{/if}
		</div>
		<Card.Title class={cn('break-all', featured ? 'text-xl' : 'text-base')}>
			<a href={repo.url} target="_blank" rel="noreferrer" class="hover:underline">
				{repo.name}
			</a>
		</Card.Title>
		<Card.Description class="line-clamp-3 min-h-10 text-sm leading-5">
			{repoSummary(repo)}
		</Card.Description>
	</Card.Header>

	<Card.Content class="space-y-4">
		<LanguageBar {repo} />
		<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
			<span class="inline-flex items-center gap-1.5">
				<CalendarIcon class="size-3.5" /> Dibuat {formatDate(repo.createdAt)}
			</span>
			<span>Push {formatDate(repo.pushedAt)}</span>
			{#if repo.openIssues > 0}
				<span>{repo.openIssues} issue terbuka</span>
			{/if}
		</div>
		{#if repo.topics.length}
			<div class="flex flex-wrap gap-1.5">
				{#each repo.topics.slice(0, featured ? 6 : 4) as topic (topic)}
					<Badge variant="outline" class="font-mono font-normal">#{topic}</Badge>
				{/each}
				{#if repo.topics.length > (featured ? 6 : 4)}
					<Badge variant="ghost">+{repo.topics.length - (featured ? 6 : 4)}</Badge>
				{/if}
			</div>
		{/if}
	</Card.Content>

	<Card.Footer class="mt-auto flex flex-wrap gap-2 border-t pt-4">
		<Button onclick={() => onSelect(repo)} class={cn(featured && 'flex-1 sm:flex-none')}>
			Detail repo
			<ArrowUpRightIcon data-icon="inline-end" />
		</Button>
		<Button variant="outline" href={repo.url} target="_blank" rel="noreferrer">
			GitHub
			<ArrowUpRightIcon data-icon="inline-end" />
		</Button>
		{#if repo.homepage}
			<Button variant="ghost" size="icon" href={repo.homepage} target="_blank" rel="noreferrer" aria-label="Buka homepage {repo.name}">
				<GlobeIcon />
				<span class="sr-only">Homepage</span>
			</Button>
		{/if}
	</Card.Footer>
</Card.Root>
