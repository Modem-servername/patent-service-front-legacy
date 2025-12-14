import devtoolsJson from 'vite-plugin-devtools-json';
import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import { sveltekit } from '@sveltejs/kit/vite';
import fs from 'fs';

export default defineConfig({
	plugins: [sveltekit(), devtoolsJson()],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'client',
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium', headless: true }]
					},
					include: ['src/**/*.svelte.{test,spec}.{js,ts}'],
					exclude: ['src/lib/server/**']
				}
			},
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	},
	server: {
		host: '0.0.0.0',
		port: 27222,
		strictPort: true,
		allowedHosts: ["trishest36.kro.kr", "localhost"],
		https: {
			key: fs.readFileSync('./certs/key.pem'),
			cert: fs.readFileSync('./certs/cert.pem')
		}
	},
	preview: {
		host: '0.0.0.0',
		port: 27222,
		strictPort: true,
		https: {
			key: fs.readFileSync('./certs/key.pem'),
			cert: fs.readFileSync('./certs/cert.pem')
		}
	}
});
