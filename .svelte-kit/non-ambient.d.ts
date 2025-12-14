
// this file is generated — do not edit it


declare module "svelte/elements" {
	export interface HTMLAttributes<T> {
		'data-sveltekit-keepfocus'?: true | '' | 'off' | undefined | null;
		'data-sveltekit-noscroll'?: true | '' | 'off' | undefined | null;
		'data-sveltekit-preload-code'?:
			| true
			| ''
			| 'eager'
			| 'viewport'
			| 'hover'
			| 'tap'
			| 'off'
			| undefined
			| null;
		'data-sveltekit-preload-data'?: true | '' | 'hover' | 'tap' | 'off' | undefined | null;
		'data-sveltekit-reload'?: true | '' | 'off' | undefined | null;
		'data-sveltekit-replacestate'?: true | '' | 'off' | undefined | null;
	}
}

export {};


declare module "$app/types" {
	export interface AppTypes {
		RouteId(): "/" | "/dashboard" | "/input" | "/output" | "/output/[analysis_id]";
		RouteParams(): {
			"/output/[analysis_id]": { analysis_id: string }
		};
		LayoutParams(): {
			"/": { analysis_id?: string };
			"/dashboard": Record<string, never>;
			"/input": Record<string, never>;
			"/output": { analysis_id?: string };
			"/output/[analysis_id]": { analysis_id: string }
		};
		Pathname(): "/" | "/dashboard" | "/dashboard/" | "/input" | "/input/" | "/output" | "/output/" | `/output/${string}` & {} | `/output/${string}/` & {};
		ResolvedPathname(): `${"" | `/${string}`}${ReturnType<AppTypes['Pathname']>}`;
		Asset(): "/robots.txt" | string & {};
	}
}