<script lang="ts">
	import { onMount } from 'svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Card, CardContent } from '$lib/components/ui/card/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import PinIcon from '@lucide/svelte/icons/pin';
	import PinOffIcon from '@lucide/svelte/icons/pin-off';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import NotebookPenIcon from '@lucide/svelte/icons/notebook-pen';
	import Link2Icon from '@lucide/svelte/icons/link-2';
	import SearchIcon from '@lucide/svelte/icons/search';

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

	let items = $state<Item[]>([]);
	let text = $state('');
	let createTags = $state('');
	let editingId = $state<number | null>(null);
	let editTitle = $state('');
	let editDesc = $state('');
	let editBody = $state('');
	let editTags = $state('');
	let q = $state('');
	let loading = $state(true);
	let saving = $state(false);
	let error = $state('');
	let notice = $state('');
	let searchTimer: ReturnType<typeof setTimeout> | undefined;

	const pinnedCount = $derived(items.filter((i) => i.pinned).length);
	const linkCount = $derived(items.filter((i) => i.kind === 'link').length);
	const topTags = $derived.by(() => {
		const counts = new Map<string, number>();
		for (const item of items) {
			for (const t of item.tags.split(',').map((x) => x.trim()).filter(Boolean)) {
				counts.set(t, (counts.get(t) ?? 0) + 1);
			}
		}
		return [...counts.entries()]
			.map(([tag, count]) => ({ tag, count }))
			.sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
			.slice(0, 8);
	});

	function fmtDate(iso: string): string {
		const d = new Date(iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z');
		if (Number.isNaN(d.getTime())) return iso;
		return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
	}

	async function readJson(res: Response): Promise<{ items?: Item[]; item?: Item; duplicate?: boolean; error?: string }> {
		const data = (await res.json().catch(() => ({}))) as {
			items?: Item[];
			item?: Item;
			duplicate?: boolean;
			error?: string;
		};
		if (!res.ok) throw new Error(data.error ?? `Gagal (${res.status})`);
		return data;
	}

	async function load() {
		loading = true;
		error = '';
		try {
			const res = await fetch(`/api/notes?q=${encodeURIComponent(q)}`);
			const data = await readJson(res);
			items = data.items ?? [];
		} catch (e) {
			error = e instanceof Error ? e.message : 'Gagal memuat catatan.';
		} finally {
			loading = false;
		}
	}

	function onSearch() {
		clearTimeout(searchTimer);
		searchTimer = setTimeout(load, 250);
	}

	async function saveOne(value: string, tags: string): Promise<boolean> {
		const res = await fetch('/api/notes', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ text: value, tags })
		});
		const data = await readJson(res);
		if (data.item) {
			items = [data.item, ...items.filter((i) => i.id !== data.item!.id)];
			return Boolean(data.duplicate);
		}
		return false;
	}

	async function save() {
		const value = text.trim();
		if (!value || saving) return;
		saving = true;
		error = '';
		notice = '';
		try {
			const lines = value.split('\n').map((l) => l.trim()).filter(Boolean);
			const allUrls = lines.length > 1 && lines.every((l) => /^https?:\/\/\S+$/i.test(l));
			if (allUrls) {
				let dup = 0;
				for (const line of lines) {
					if (await saveOne(line, createTags)) dup++;
				}
				notice = `${lines.length} item disimpan${dup ? `, ${dup} di antaranya sudah ada sebelumnya` : ''}.`;
			} else {
				const dup = await saveOne(value, createTags);
				notice = dup ? 'Link itu sudah pernah disimpan.' : 'Tersimpan.';
			}
			text = '';
			createTags = '';
		} catch (e) {
			error = e instanceof Error ? e.message : 'Gagal menyimpan.';
		} finally {
			saving = false;
		}
	}

	async function togglePin(item: Item) {
		error = '';
		try {
			const res = await fetch(`/api/notes/${item.id}`, {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ pinned: !item.pinned })
			});
			const data = await readJson(res);
			if (data.item) items = items.map((i) => (i.id === item.id ? data.item! : i));
		} catch (e) {
			error = e instanceof Error ? e.message : 'Gagal mengubah pin.';
		}
	}

	function startEdit(item: Item) {
		error = '';
		editingId = item.id;
		editTitle = item.title;
		editDesc = item.description;
		editBody = item.body;
		editTags = item.tags;
	}

	async function saveEdit(item: Item) {
		error = '';
		try {
			const payload: Record<string, string> =
				item.kind === 'link'
					? { title: editTitle, description: editDesc, tags: editTags }
					: { title: editTitle, body: editBody, tags: editTags };
			const res = await fetch(`/api/notes/${item.id}`, {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(payload)
			});
			const data = await readJson(res);
			if (data.item) items = items.map((i) => (i.id === item.id ? data.item! : i));
			editingId = null;
		} catch (e) {
			error = e instanceof Error ? e.message : 'Gagal menyimpan perubahan.';
		}
	}

	async function remove(item: Item) {
		if (!confirm(`Hapus "${item.title}"?`)) return;
		error = '';
		try {
			const res = await fetch(`/api/notes/${item.id}`, { method: 'DELETE' });
			await readJson(res);
			items = items.filter((i) => i.id !== item.id);
		} catch (e) {
			error = e instanceof Error ? e.message : 'Gagal menghapus.';
		}
	}

	function tagList(item: Item): string[] {
		return item.tags ? item.tags.split(',').map((t) => t.trim()).filter(Boolean) : [];
	}

	onMount(load);
</script>

<svelte:head>
	<title>Dashboard — aryv.loc.cc</title>
	<meta name="robots" content="noindex,nofollow" />
</svelte:head>

<main class="min-w-0 flex-1">
	<div class="flex items-center justify-between md:hidden">
		<a href="/" class="font-mono text-xs tracking-widest text-zinc-500">← ARYV.LOC.CC</a>
		<span class="flex items-center gap-3 font-mono text-xs text-zinc-500">
			<a href="/app/projects" class="text-lime-200">Projects</a>
			<span>{items.length} item</span>
		</span>
	</div>

	<header class="mt-4 md:mt-0">
		<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">Dashboard</h1>
		<p class="mt-3 flex flex-wrap gap-2 font-mono text-[11px] text-zinc-500">
			<Badge variant="outline">{linkCount} link</Badge>
			<Badge variant="outline">{items.length - linkCount} catatan</Badge>
			<Badge variant="secondary" class="bg-lime-400/10 text-lime-200">{pinnedCount} ter-pin</Badge>
		</p>
	</header>

			<form
				class="mt-6"
				onsubmit={(e) => {
					e.preventDefault();
					save();
				}}
			>
				<label class="sr-only" for="paste-box">Link atau catatan baru</label>
				<textarea
					id="paste-box"
					bind:value={text}
					rows="3"
					placeholder="Paste link di sini… atau tulis catatan"
					class="w-full resize-y rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-[15px] leading-relaxed placeholder:text-zinc-600 focus:border-lime-400/50 focus:outline-none"
				></textarea>
				<label class="sr-only" for="create-tags">Tag (opsional)</label>
				<Input
					id="create-tags"
					type="text"
					bind:value={createTags}
					placeholder="Tag opsional, pisah koma — mis. roadmap, project-x"
					class="mt-3 h-10 rounded-xl border-white/10 bg-white/[0.04] px-4"
				/>
				<div class="mt-3 flex items-center justify-between gap-3">
					<p class="text-xs text-zinc-600">Beberapa link sekaligus: satu per baris.</p>
					<Button
						type="submit"
						size="lg"
						disabled={!text.trim() || saving}
						class="rounded-full bg-lime-400 px-5 font-semibold text-zinc-950 hover:bg-lime-300"
					>
						<NotebookPenIcon data-icon="inline-start" />
						{saving ? 'Menyimpan…' : 'Simpan'}
					</Button>
				</div>
			</form>

			{#if notice}
				<p class="mt-3 text-sm text-lime-300" role="status">{notice}</p>
			{/if}
			{#if error}
				<p class="mt-3 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-200" role="alert">{error}</p>
			{/if}

			<div class="relative mt-6">
				<SearchIcon class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
				<label class="sr-only" for="search-box">Cari catatan</label>
				<Input
					id="search-box"
					type="search"
					bind:value={q}
					oninput={onSearch}
					placeholder="Cari judul, isi, deskripsi, atau tag…"
					class="h-10 rounded-full border-white/10 bg-white/[0.04] pl-10 pr-4"
				/>
			</div>

			{#if topTags.length}
				<div class="mt-3 flex flex-wrap items-center gap-1.5">
					<Button
						type="button"
						size="xs"
						variant={q === '' ? 'default' : 'outline'}
						class="rounded-full font-mono"
						onclick={() => {
							q = '';
							load();
						}}
					>
						Semua
					</Button>
					{#each topTags as entry}
						<Button
							type="button"
							size="xs"
							variant={q === entry.tag ? 'default' : 'outline'}
							class="rounded-full font-mono"
							onclick={() => {
								q = entry.tag;
								load();
							}}
						>
							#{entry.tag} · {entry.count}
						</Button>
					{/each}
				</div>
			{/if}

			{#if loading}
				<p class="mt-10 text-sm text-zinc-500">Memuat…</p>
			{:else if items.length === 0}
				<Card class="mt-10 border-dashed border-white/10 bg-transparent shadow-none">
					<CardContent class="px-6 py-12 text-center">
						<p class="text-zinc-300">{q ? 'Tidak ada yang cocok dengan pencarianmu.' : 'Belum ada catatan.'}</p>
						<p class="mt-1 text-sm text-zinc-600">Link atau catatan pertamamu akan muncul di sini.</p>
					</CardContent>
				</Card>
			{:else}
				<ul class="mt-6 space-y-4">
					{#each items as item (item.id)}
						<li>
							<Card class="overflow-hidden border-white/10 bg-white/[0.03] shadow-none">
							{#if item.image_url}
								<img
									src={item.image_url}
									alt=""
									loading="lazy"
									referrerpolicy="no-referrer"
									class="h-44 w-full object-cover sm:h-56"
									onerror={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
								/>
							{/if}
							<CardContent class="px-4 py-4 sm:px-5">
								<div class="flex items-start justify-between gap-3">
									<div class="min-w-0">
										<p class="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
											{#if item.kind === 'link'}
												<Link2Icon class="size-3.5" /> link · {fmtDate(item.created_at)}
											{:else}
												<NotebookPenIcon class="size-3.5" /> catatan · {fmtDate(item.created_at)}
											{/if}
											{#if item.pinned}
												<span class="text-lime-300">· ter-pin</span>
											{/if}
										</p>
										<h2 class="mt-1.5 text-[17px] font-medium leading-snug">
											{#if item.url}
												<a href={item.url} target="_blank" rel="noopener noreferrer" class="hover:text-lime-200 hover:underline">{item.title}</a>
											{:else}
												{item.title}
											{/if}
										</h2>
									</div>
									<div class="flex shrink-0 items-center gap-1">
										{#if item.url}
											<Button
												href={item.url}
												target="_blank"
												rel="noopener noreferrer"
												variant="ghost"
												size="icon-sm"
												aria-label="Buka link asli"
												title="Buka link asli"
												class="rounded-full text-zinc-400 hover:text-zinc-100"
											>
												<ExternalLinkIcon />
											</Button>
										{/if}
										<Button
											type="button"
											variant="ghost"
											size="icon-sm"
											onclick={() => startEdit(item)}
											aria-label="Edit catatan ini"
											title="Edit"
											class="rounded-full text-zinc-400 hover:text-zinc-100"
										>
											<PencilIcon />
										</Button>
										<Button
											type="button"
											variant="ghost"
											size="icon-sm"
											onclick={() => togglePin(item)}
											aria-label={item.pinned ? 'Lepas pin' : 'Pin catatan ini'}
											title={item.pinned ? 'Lepas pin' : 'Pin'}
											class="rounded-full {item.pinned ? 'text-lime-300 hover:text-lime-200' : 'text-zinc-400 hover:text-zinc-100'}"
										>
											{#if item.pinned}
												<PinOffIcon />
											{:else}
												<PinIcon />
											{/if}
										</Button>
										<Button
											type="button"
											variant="ghost"
											size="icon-sm"
											onclick={() => remove(item)}
											aria-label="Hapus catatan ini"
											title="Hapus"
											class="rounded-full text-zinc-400 hover:text-red-300"
										>
											<Trash2Icon />
										</Button>
									</div>
								</div>

								{#if editingId === item.id}
									<form
										class="mt-3 space-y-2"
										onsubmit={(e) => {
											e.preventDefault();
											saveEdit(item);
										}}
									>
										<label class="sr-only" for={`edit-title-${item.id}`}>Judul</label>
										<Input
											id={`edit-title-${item.id}`}
											type="text"
											bind:value={editTitle}
											class="h-10 rounded-xl border-white/10 bg-white/[0.04] px-3"
										/>
										{#if item.kind === 'link'}
											<label class="sr-only" for={`edit-desc-${item.id}`}>Deskripsi</label>
											<textarea
												id={`edit-desc-${item.id}`}
												bind:value={editDesc}
												rows="2"
												class="w-full resize-y rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm leading-relaxed focus:border-lime-400/50 focus:outline-none"
											></textarea>
										{:else}
											<label class="sr-only" for={`edit-body-${item.id}`}>Isi catatan</label>
											<textarea
												id={`edit-body-${item.id}`}
												bind:value={editBody}
												rows="4"
												class="w-full resize-y rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm leading-relaxed focus:border-lime-400/50 focus:outline-none"
											></textarea>
										{/if}
										<label class="sr-only" for={`edit-tags-${item.id}`}>Tag, pisah koma</label>
										<Input
											id={`edit-tags-${item.id}`}
											type="text"
											bind:value={editTags}
											placeholder="roadmap, project-x"
											class="h-10 rounded-xl border-white/10 bg-white/[0.04] px-3 font-mono text-xs"
										/>
										<div class="flex justify-end gap-2 pt-1">
											<Button type="button" variant="ghost" size="sm" onclick={() => (editingId = null)}>Batal</Button>
											<Button type="submit" size="sm" class="bg-lime-400 font-semibold text-zinc-950 hover:bg-lime-300">Simpan</Button>
										</div>
									</form>
								{:else}
								{#if item.kind === 'link' && item.description}
									<p class="mt-2 text-sm leading-relaxed text-zinc-300">{item.description}</p>
								{/if}
								{#if item.kind === 'note'}
									<p class="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">{item.body}</p>
								{:else if item.body}
									<p class="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-zinc-500">{item.body}</p>
								{/if}

								{#if tagList(item).length}
									<p class="mt-3 flex flex-wrap gap-1.5">
										{#each tagList(item) as tag}
											<Button
												type="button"
												size="xs"
												variant="outline"
												class="rounded-full border-lime-400/25 bg-lime-400/10 font-mono text-lime-200 hover:bg-lime-400/20 hover:text-lime-100"
												onclick={() => {
													q = tag;
													load();
												}}
											>
												#{tag}
											</Button>
										{/each}
									</p>
								{/if}
								{/if}
							</CardContent>
							</Card>
						</li>
					{/each}
				</ul>
			{/if}
</main>
