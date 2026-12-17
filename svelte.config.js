import adapter from '@sveltejs/adapter-cloudflare';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	kit: {
		// remoteBindings off supaya prerender/build lokal tidak wajib token Cloudflare.
		// Binding produksi (D1, AI) tetap dibaca dari wrangler.toml saat deploy.
		adapter: adapter({ platformProxy: { remoteBindings: false } })
	}
};

export default config;
