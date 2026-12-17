import { json, type RequestHandler } from '@sveltejs/kit';
import { cfEnv, createItem, listItems } from '$lib/server/notes';

export const GET: RequestHandler = async ({ url, platform }) => {
	try {
		const env = cfEnv(platform);
		const items = await listItems(env.DB, url.searchParams.get('q') ?? '');
		return json({ items });
	} catch (e) {
		return json({ error: e instanceof Error ? e.message : 'Gagal memuat catatan.' }, { status: 500 });
	}
};

export const POST: RequestHandler = async ({ request, platform }) => {
	try {
		const env = cfEnv(platform);
		const body = (await request.json()) as { text?: unknown };
		if (typeof body.text !== 'string' || !body.text.trim()) {
			return json({ error: 'Teks atau link kosong.' }, { status: 400 });
		}
		const { item, duplicate } = await createItem(env, body.text);
		return json({ item, duplicate });
	} catch (e) {
		return json({ error: e instanceof Error ? e.message : 'Gagal menyimpan.' }, { status: 500 });
	}
};
