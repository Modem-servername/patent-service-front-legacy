const manifest = (() => {
function __memo(fn) {
	let value;
	return () => value ??= (value = fn());
}

return {
	appDir: "_app",
	appPath: "_app",
	assets: new Set(["robots.txt"]),
	mimeTypes: {".txt":"text/plain"},
	_: {
		client: {start:"_app/immutable/entry/start.CKQHIlnp.js",app:"_app/immutable/entry/app.Jilvu29y.js",imports:["_app/immutable/entry/start.CKQHIlnp.js","_app/immutable/chunks/DGPz1MEv.js","_app/immutable/chunks/C7FVTUtv.js","_app/immutable/chunks/kEqTPDCD.js","_app/immutable/entry/app.Jilvu29y.js","_app/immutable/chunks/C7FVTUtv.js","_app/immutable/chunks/DgQxUeAv.js","_app/immutable/chunks/BsJbvRkY.js","_app/immutable/chunks/kEqTPDCD.js","_app/immutable/chunks/DjByBZy8.js","_app/immutable/chunks/DQk7xqyc.js","_app/immutable/chunks/qjgXr5be.js","_app/immutable/chunks/KI_wUsDZ.js"],stylesheets:[],fonts:[],uses_env_dynamic_public:false},
		nodes: [
			__memo(() => import('./chunks/0-DHTxJX7d.js')),
			__memo(() => import('./chunks/1-BpYYpFX6.js')),
			__memo(() => import('./chunks/2-CRlbzmRC.js')),
			__memo(() => import('./chunks/3-BdDmgPWs.js')),
			__memo(() => import('./chunks/4-B1V0XPg_.js')),
			__memo(() => import('./chunks/5-BBdPF1ct.js'))
		],
		remotes: {
			
		},
		routes: [
			{
				id: "/",
				pattern: /^\/$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 2 },
				endpoint: null
			},
			{
				id: "/dashboard",
				pattern: /^\/dashboard\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 3 },
				endpoint: null
			},
			{
				id: "/input",
				pattern: /^\/input\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 4 },
				endpoint: null
			},
			{
				id: "/output/[analysis_id]",
				pattern: /^\/output\/([^/]+?)\/?$/,
				params: [{"name":"analysis_id","optional":false,"rest":false,"chained":false}],
				page: { layouts: [0,], errors: [1,], leaf: 5 },
				endpoint: null
			}
		],
		prerendered_routes: new Set([]),
		matchers: async () => {
			
			return {  };
		},
		server_assets: {}
	}
}
})();

const prerendered = new Set([]);

const base = "";

export { base, manifest, prerendered };
//# sourceMappingURL=manifest.js.map
