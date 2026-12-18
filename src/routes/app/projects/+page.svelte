<script lang="ts">
	import { onMount } from 'svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Card, CardContent } from '$lib/components/ui/card/index.js';
	import FolderKanbanIcon from '@lucide/svelte/icons/folder-kanban';

	interface Item {
		id: number;
		kind: 'link' | 'note';
		url: string | null;
		title: string;
		body: string;
		description: string;
		tags: string;
		image_url: string | null;
		pinned: number;
		created_at: string;
	}

	interface ProjectSummary {
		name: string;
		items: Item[];
		done: number;
		pinned: number;
		links: number;
		latest: string;
	}

	let items = $state<Item[]>([]);
	let loading = $state(true);
	let error = $state('');
	let selected = $state<string | null>(null);

	function fmtDate(iso: string): string {
		const d = new Date(iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z');
		if (Number.isNaN(d.getTime())) return iso;
		return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
	}

	function tagList(item: Item): string[] {
		return item.tags ? item.tags.split(',').map((t) => t.trim()).filter(Boolean) : [];
	}

	function hasTag(item: Item, tag: string): boolean {
		return tagList(item).includes(tag);
	}

	function statusOf(item: Item): string | null {
		if (hasTag(item, 'done')) return 'done';
		if (hasTag(item, 'proses')) return 'proses';
		if (hasTag(item, 'backlog')) return 'backlog';
		return null;
	}

	const projects = $derived.by<ProjectSummary[]>(() => {
		const groups = new Map<string, Item[]>();
		for (const item of items) {
			for (const tag of tagList(item)) {
				if (!tag.startsWith('project-')) continue;
				const name = tag.slice('project-'.length);
				if (!name) continue;
				const list = groups.get(name) ?? [];
				list.push(item);
				groups.set(name, list);
			}
		}
		return [...groups.entries()]
			.map(([name, its]) => ({
				name,
				items: its,
				done: its.filter((i) => hasTag(i, 'done')).length,
				pinned: its.filter((i) => i.pinned).length,
				links: its.filter((i) => i.kind === 'link').length,
				latest: its.reduce((max, i) => (i.created_at > max ? i.created_at : max), '')
			}))
			.sort((a, b) => (a.latest < b.latest ? 1 : -1));
	});

	const selectedProject = $derived(projects.find((p) => p.name === selected) ?? null);
	const roadmapItems = $derived(
		(selectedProject?.items ?? [])
			.filter((i) => hasTag(i, 'roadmap'))
			.sort((a, b) => (a.created_at < b.created_at ? -1 : 1))
	);

	async function load() {
		loading = true;
		error = '';
		try {
			const res = await fetch('/api/notes?q=');
			const data = (await res.json().catch(() => ({}))) as { items?: Item[]; error?: string };
			if (!res.ok) throw new Error(data.error ?? `Gagal (${res.status})`);
			items = data.items ?? [];
		} catch (e) {
			error = e instanceof Error ? e.message : 'Gagal memuat project.';
		} finally {
			loading = false;
		}
	}

	onMount(load);
</script>

<svelte:head>
	<title>Projects — aryv.loc.cc</title>
	<meta name="robots" content="noindex,nofollow" />
</svelte:head>

<main class="min-w-0 flex-1">
	<div class="flex items-center justify-between md:hidden">
		<a href="/" class="font-mono text-xs tracking-widest text-zinc-500">← ARYV.LOC.CC</a>
		<span class="flex items-center gap-3 font-mono text-xs text-zinc-500">
			<a href="/app" class="text-lime-200">Notes</a>
			<span>{projects.length} project</span>
		</span>
	</div>

	<header class="mt-4 md:mt-0">
		<h1 class="flex items-center gap-2 text-2xl font-semibold tracking-tight sm:text-3xl">
			<FolderKanbanIcon class="size-7 text-lime-300" />
			Projects
		</h1>
		<p class="mt-3 flex flex-wrap gap-2 font-mono text-[11px] text-zinc-500">
			<Badge variant="outline">{projects.length} project</Badge>
			<Badge variant="secondary" class="bg-lime-400/10 text-lime-200">
				{projects.reduce((n, p) => n + p.done, 0)} item done
			</Badge>
		</p>
	</header>

	{#if error}
		<p class="mt-4 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-200" role="alert">{error}</p>
	{/if}

	{#if loading}
		<p class="mt-10 text-sm text-zinc-500">Memuat…</p>
	{:else if projects.length === 0}
		<Card class="mt-8 border-dashed border-white/10 bg-transparent shadow-none">
			<CardContent class="px-6 py-12 text-center">
				<p class="text-zinc-300">Belum ada project.</p>
				<p class="mx-auto mt-1 max-w-md text-sm text-zinc-600">
					Di Notes, tag catatan atau link dengan <code class="text-zinc-400">project-&lt;nama&gt;</code>, lalu
					project itu muncul di sini.
				</p>
				<Button href="/app" size="sm" class="mt-4 bg-lime-400 font-semibold text-zinc-950 hover:bg-lime-300">Buka Notes</Button>
			</CardContent>
		</Card>
	{:else}
		<ul class="mt-6 grid gap-4 sm:grid-cols-2">
			{#each projects as project}
				<li>
					<Card
						class="h-full border-white/10 bg-white/[0.03] shadow-none transition hover:border-lime-400/30 {selected === project.name
							? 'border-lime-400/50'
							: ''}"
					>
						<CardContent class="px-5 py-4">
							<div class="flex items-start justify-between gap-3">
								<div class="min-w-0">
									<h2 class="truncate text-lg font-medium">{project.name}</h2>
									<p class="mt-0.5 font-mono text-[11px] text-zinc-500">
										{project.items.length} item · {project.links} link · {project.items.length - project.links} catatan
										{#if project.pinned}· {project.pinned} pin{/if}
									</p>
								</div>
								<Badge variant="secondary" class="bg-lime-400/10 text-lime-200">
									{project.done}/{project.items.length} done
								</Badge>
							</div>
							<div class="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
								<div
									class="h-full rounded-full bg-lime-400"
									style="width: {project.items.length ? Math.round((project.done / project.items.length) * 100) : 0}%"
								></div>
							</div>
							<div class="mt-3 flex items-center justify-between">
								<span class="font-mono text-[11px] text-zinc-600">terakhir {fmtDate(project.latest)}</span>
								<Button
									type="button"
									size="sm"
									variant={selected === project.name ? 'secondary' : 'outline'}
									class="rounded-full"
									onclick={() => (selected = selected === project.name ? null : project.name)}
								>
									{selected === project.name ? 'Tutup' : 'Lihat'}
								</Button>
							</div>
						</CardContent>
					</Card>
				</li>
			{/each}
		</ul>

		{#if selectedProject}
			<section class="mt-8" aria-label={`Detail project ${selectedProject.name}`}>
				<h2 class="text-xl font-semibold tracking-tight">
					{selectedProject.name}
					<span class="ml-2 font-mono text-xs font-normal text-zinc-500">{selectedProject.items.length} item</span>
				</h2>

				{#if roadmapItems.length}
					<h3 class="mt-6 font-mono text-[11px] uppercase tracking-widest text-zinc-500">Roadmap</h3>
					<ol class="mt-3 space-y-0 border-l border-white/10 pl-5">
						{#each roadmapItems as item}
							<li class="relative pb-4 last:pb-0">
								<span class="absolute -left-[25px] top-1.5 size-2 rounded-full bg-lime-400"></span>
								<p class="font-mono text-[11px] text-zinc-500">{fmtDate(item.created_at)}{hasTag(item, 'done') ? ' · done' : ''}</p>
								<p class="mt-0.5 text-sm text-zinc-200">
									{#if item.url}
										<a href={item.url} target="_blank" rel="noopener noreferrer" class="hover:text-lime-200 hover:underline">{item.title}</a>
									{:else}
										{item.title}
									{/if}
								</p>
							</li>
						{/each}
					</ol>
				{/if}

				<h3 class="mt-6 font-mono text-[11px] uppercase tracking-widest text-zinc-500">Semua item</h3>
				<ul class="mt-3 space-y-2">
					{#each selectedProject.items as item}
						<li class="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
							<div class="flex flex-wrap items-center gap-2">
								<p class="min-w-0 flex-1 text-sm font-medium">
									{#if item.url}
										<a href={item.url} target="_blank" rel="noopener noreferrer" class="hover:text-lime-200 hover:underline">{item.title}</a>
									{:else}
										{item.title}
									{/if}
								</p>
								{#if statusOf(item)}
									<Badge
										variant="secondary"
										class={statusOf(item) === 'done' ? 'bg-lime-400/10 text-lime-200' : 'bg-white/5 text-zinc-300'}
									>
										{statusOf(item)}
									</Badge>
								{/if}
								<Badge variant="outline" class="font-mono normal-case">{item.kind}</Badge>
							</div>
							<p class="mt-1 font-mono text-[11px] text-zinc-600">{fmtDate(item.created_at)} · {tagList(item).join(' ')}</p>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	{/if}
</main>
