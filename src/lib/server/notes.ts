export interface Item {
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

export interface CfEnv {
	DB: D1Database;
	AI?: Ai;
}

export function cfEnv(platform: App.Platform | undefined): CfEnv {
	const env = platform?.env;
	if (!env?.DB) throw new Error('Binding D1 (DB) belum tersedia. Pasang wrangler.toml + D1 dulu.');
	return env as unknown as CfEnv;
}

function decodeEntities(s: string): string {
	return s
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;|&apos;/g, "'")
		.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
		.replace(/&nbsp;/g, ' ');
}

function clean(s: string | undefined, max = 500): string {
	if (!s) return '';
	return decodeEntities(s).replace(/\s+/g, ' ').trim().slice(0, max);
}

function metaContent(html: string, key: string): string {
	const k = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	const m1 = new RegExp(`<meta[^>]+(?:property|name)=["']${k}["'][^>]*content=["']([^"']*)["']`, 'i').exec(html);
	if (m1) return clean(m1[1]);
	const m2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${k}["']`, 'i').exec(html);
	return m2 ? clean(m2[1]) : '';
}

function stripText(html: string, max = 3500): string {
	const text = html
		.replace(/<script[\s\S]*?<\/script>/gi, ' ')
		.replace(/<style[\s\S]*?<\/style>/gi, ' ')
		.replace(/<[^>]+>/g, ' ');
	return clean(text, max);
}

interface LinkMeta {
	title: string;
	description: string;
	image_url: string | null;
	excerpt: string;
}

async function fetchLinkMeta(url: string): Promise<LinkMeta> {
	const host = new URL(url).hostname;
	const fallback: LinkMeta = { title: host, description: '', image_url: null, excerpt: '' };
	try {
		const res = await fetch(url, {
			redirect: 'follow',
			signal: AbortSignal.timeout(8000),
			headers: {
				'user-agent': 'Mozilla/5.0 (compatible; aryv-notes/1.0; +https://aryv.loc.cc/app)',
				accept: 'text/html,application/xhtml+xml'
			}
		});
		const type = res.headers.get('content-type') ?? '';
		if (!res.ok || !type.includes('text/html')) return fallback;

		// Cap ukuran supaya situs raksasa tidak menghabiskan CPU Worker gratis.
		const reader = res.body?.getReader();
		if (!reader) return fallback;
		const decoder = new TextDecoder();
		let html = '';
		let total = 0;
		while (total < 262144) {
			const { done, value } = await reader.read();
			if (done) break;
			total += value.byteLength;
			html += decoder.decode(value, { stream: true });
			if (total >= 262144) break;
		}
		await reader.cancel().catch(() => {});

		const finalUrl = res.url || url;
		const title =
			clean((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1]) ||
			metaContent(html, 'og:title') ||
			host;
		const description = metaContent(html, 'og:description') || metaContent(html, 'description');
		const img = metaContent(html, 'og:image') || metaContent(html, 'twitter:image');
		let image_url: string | null = null;
		if (img) {
			try {
				image_url = new URL(img, finalUrl).href;
			} catch {
				image_url = null;
			}
		}
		return { title, description, image_url, excerpt: stripText(html) };
	} catch {
		return fallback;
	}
}

async function summarize(ai: Ai, meta: LinkMeta, extra: string): Promise<{ description: string; tags: string }> {
	const source = [meta.title, meta.description, meta.excerpt, extra].filter(Boolean).join('\n\n').slice(0, 4000);
	if (!source) return { description: meta.description, tags: '' };
	try {
		const out = (await ai.run('@cf/meta/llama-3.1-8b-instruct', {
			messages: [
				{
					role: 'system',
					content:
						'Kamu membantu merangkum tautan untuk catatan pribadi. Balas HANYA JSON valid: {"description":"1-2 kalimat Bahasa Indonesia","tags":["tag1","tag2"]}. Deskripsi harus berdasarkan sumbernya, jangan mengarang fakta baru. Tag maksimal 5, huruf kecil, tanpa spasi (pakai tanda hubung bila perlu).'
				},
				{ role: 'user', content: source }
			],
			max_tokens: 220
		})) as { response?: unknown };
		const raw = typeof out.response === 'string' ? out.response : JSON.stringify(out.response ?? '');
		const m = /\{[\s\S]*\}/.exec(raw);
		if (!m) return { description: meta.description, tags: '' };
		const parsed = JSON.parse(m[0]) as { description?: unknown; tags?: unknown };
		const description = clean(typeof parsed.description === 'string' ? parsed.description : '', 400);
		const tags = Array.isArray(parsed.tags)
			? parsed.tags
					.filter((t): t is string => typeof t === 'string')
					.map((t) => clean(t, 30).toLowerCase().replace(/\s+/g, '-'))
					.filter(Boolean)
					.slice(0, 5)
					.join(',')
			: '';
		return { description: description || meta.description, tags };
	} catch {
		return { description: meta.description, tags: '' };
	}
}

export function parseTags(input: string | string[]): string[] {
	const arr = Array.isArray(input) ? input : input.split(',');
	const seen = new Set<string>();
	const out: string[] = [];
	for (const raw of arr) {
		const t = clean(raw, 30).toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
		if (t && !seen.has(t)) {
			seen.add(t);
			out.push(t);
		}
		if (out.length >= 8) break;
	}
	return out;
}

export function normalizeTags(input: string | string[]): string {
	return parseTags(input).join(',');
}

async function tagNote(ai: Ai, text: string): Promise<string> {
	try {
		const out = (await ai.run('@cf/meta/llama-3.1-8b-instruct', {
			messages: [
				{
					role: 'system',
					content:
						'Beri tag untuk catatan pribadi ini. Balas HANYA JSON valid: {"tags":["tag1","tag2"]}. Tag maksimal 5, huruf kecil, tanpa spasi (pakai tanda hubung) dan berdasarkan isi catatan. Kalau isinya rencana atau langkah suatu proyek, sertakan tag "roadmap" atau "project" yang sesuai; jangan memaksa tag kategori kalau isinya bukan itu.'
				},
				{ role: 'user', content: text.slice(0, 1200) }
			],
			max_tokens: 120
		})) as { response?: unknown };
		const raw = typeof out.response === 'string' ? out.response : JSON.stringify(out.response ?? '');
		const m = /\{[\s\S]*\}/.exec(raw);
		if (!m) return '';
		const parsed = JSON.parse(m[0]) as { tags?: unknown };
		return Array.isArray(parsed.tags) ? parseTags(parsed.tags).slice(0, 5).join(',') : '';
	} catch {
		return '';
	}
}

export async function listItems(db: D1Database, q: string): Promise<Item[]> {
	const needle = q.trim().slice(0, 100);
	const { results } = await db
		.prepare(
			`SELECT * FROM items
			 WHERE ? = '' OR instr(lower(title), lower(?)) > 0 OR instr(lower(body), lower(?)) > 0
				 OR instr(lower(description), lower(?)) > 0 OR instr(lower(tags), lower(?)) > 0
				 OR instr(lower(coalesce(url,'')), lower(?)) > 0
			 ORDER BY pinned DESC, created_at DESC LIMIT 200`
		)
		.bind(needle, needle, needle, needle, needle, needle)
		.all<Item>();
	return results;
}

export async function createItem(
	env: CfEnv,
	rawText: string,
	manualTags = ''
): Promise<{ item: Item; duplicate: boolean }> {
	const text = rawText.trim().slice(0, 5000);
	if (!text) throw new Error('Teks kosong.');

	const urlMatch = /https?:\/\/[^\s<>"']+/i.exec(text);
	if (urlMatch) {
		const url = urlMatch[0].replace(/[),.;]+$/, '');
		try {
			const parsed = new URL(url);
			if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('bad protocol');
		} catch {
			throw new Error('URL tidak valid.');
		}
		const existing = await env.DB.prepare('SELECT * FROM items WHERE url = ?').bind(url).first<Item>();
		if (existing) return { item: existing, duplicate: true };

		const note = text.replace(url, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 2000);
		const meta = await fetchLinkMeta(url);
		const ai = env.AI ? await summarize(env.AI, meta, note) : { description: meta.description, tags: '' };
		const title = meta.title.slice(0, 300);
		const description = (ai.description || meta.description || meta.excerpt.slice(0, 220)).slice(0, 400);
		const tags = normalizeTags([...parseTags(manualTags), ...parseTags(ai.tags)]);
		const res = await env.DB.prepare(
			'INSERT INTO items (kind, url, title, body, description, tags, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)'
		)
			.bind('link', url, title, note, description, tags, meta.image_url)
			.run<{ meta?: { last_row_id?: number } }>();
		const id = res?.meta?.last_row_id;
		const item = id
			? await env.DB.prepare('SELECT * FROM items WHERE id = ?').bind(id).first<Item>()
			: await env.DB.prepare('SELECT * FROM items WHERE url = ?').bind(url).first<Item>();
		if (!item) throw new Error('Gagal menyimpan tautan.');
		return { item, duplicate: false };
	}

	const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
	const title = (lines[0] ?? 'Catatan').slice(0, 120);
	// Tag manual dari user menang; kalau kosong, AI yang men-tag isi catatannya.
	const tags = normalizeTags(manualTags) || (env.AI ? await tagNote(env.AI, text) : '');
	const res = await env.DB.prepare(
		'INSERT INTO items (kind, title, body, description, tags) VALUES (?, ?, ?, ?, ?)'
	)
		.bind('note', title, text, text.slice(0, 280), tags)
		.run<{ meta?: { last_row_id?: number } }>();
	const id = res?.meta?.last_row_id;
	if (!id) throw new Error('Gagal menyimpan catatan.');
	const item = await env.DB.prepare('SELECT * FROM items WHERE id = ?').bind(id).first<Item>();
	if (!item) throw new Error('Gagal menyimpan catatan.');
	return { item, duplicate: false };
}
