import * as server from '../entries/pages/dashboard/_page.server.ts.js';

export const index = 3;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/dashboard/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/dashboard/+page.server.ts";
export const imports = ["_app/immutable/nodes/3.CUqovQPA.js","_app/immutable/chunks/BsJbvRkY.js","_app/immutable/chunks/C7FVTUtv.js","_app/immutable/chunks/Bh72a4CB.js","_app/immutable/chunks/kEqTPDCD.js","_app/immutable/chunks/DgQxUeAv.js","_app/immutable/chunks/DjByBZy8.js","_app/immutable/chunks/DQk7xqyc.js","_app/immutable/chunks/Cx1LvX64.js","_app/immutable/chunks/J3dIIZB-.js","_app/immutable/chunks/DzaSIqkk.js","_app/immutable/chunks/KI_wUsDZ.js","_app/immutable/chunks/C4V13fvH.js","_app/immutable/chunks/DGPz1MEv.js"];
export const stylesheets = ["_app/immutable/assets/app.FusquUiL.css","_app/immutable/assets/3.DpXBRBK7.css"];
export const fonts = [];
