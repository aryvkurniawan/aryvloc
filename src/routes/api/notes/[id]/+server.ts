import { json, type RequestHandler } from '@sveltejs/kit';
import { cfEnv, normalizeTags, type Item } from '$lib/server/notes';

function cleanField(v: unknown, max: number): string | null {
	if (typeof v !== 'string') return null;
	return v.replace(/\s+/g, ' ').trim().slice(0, max);
}

export const PATCH: RequestHandler = async ({ request, params, platform }) => {
	try {
		const env = cfEnv(platform);
		const id = Number(params.id);
		if (!Number.isInteger(id) || id <= 0) return json({ error: 'ID tidak valid.' }, { status: 400 });
		const body = (await request.json()) as Record<string, unknown>;

		const sets: string[] = [];
		const values: unknown[] = [];
		if (typeof body.pinned === 'boolean') {
			sets.push('pinned = ?');
			values.push(body.pinned ? 1 : 0);
		}
		for (const [field, max] of [
			['title', 300],
			['description', 400],
			['tags', 200],
			['body', 5000]
		] as const) {
			const raw = cleanField(body[field], max);
			if (raw !== null) {
				sets.push(`${field} = ?`);
				values.push(field === 'tags' ? normalizeTags(raw) : raw);
			}
		}
		// Isi catatan yang diubah ikut memperbarui deskripsinya, kecuali deskripsi juga dikirim.
		if (typeof body.body === 'string' && !('description' in body)) {
			sets.push('description = ?');
			values.push(body.body.trim().slice(0, 280));
		}
		if (sets.length === 0) return json({ error: 'Tidak ada perubahan.' }, { status: 400 });

		await env.DB.prepare(`UPDATE items SET ${sets.join(', ')} WHERE id = ?`)
			.bind(...values, id)
			.run();
		const item = await env.DB.prepare('SELECT * FROM items WHERE id = ?').bind(id).first<Item>();
		if (!item) return json({ error: 'Catatan tidak ditemukan.' }, { status: 404 });
		return json({ item });
	} catch (e) {
		return json({ error: e instanceof Error ? e.message : 'Gagal mengubah catatan.' }, { status: 500 });
	}
};

export const DELETE: RequestHandler = async ({ params, platform }) => {
	try {
		const env = cfEnv(platform);
		const id = Number(params.id);
		if (!Number.isInteger(id) || id <= 0) return json({ error: 'ID tidak valid.' }, { status: 400 });
		await env.DB.prepare('DELETE FROM items WHERE id = ?').bind(id).run();
		return json({ ok: true });
	} catch (e) {
		return json({ error: e instanceof Error ? e.message : 'Gagal menghapus catatan.' }, { status: 500 });
	}
};
