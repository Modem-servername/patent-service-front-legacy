import * as server from '../entries/pages/input/_page.server.ts.js';

export const index = 4;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/input/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/input/+page.server.ts";
export const imports = ["_app/immutable/nodes/4.B_2dcbBw.js","_app/immutable/chunks/BsJbvRkY.js","_app/immutable/chunks/C7FVTUtv.js","_app/immutable/chunks/Bh72a4CB.js","_app/immutable/chunks/kEqTPDCD.js","_app/immutable/chunks/DgQxUeAv.js","_app/immutable/chunks/DjByBZy8.js","_app/immutable/chunks/DQk7xqyc.js","_app/immutable/chunks/J3dIIZB-.js","_app/immutable/chunks/DzaSIqkk.js","_app/immutable/chunks/BEdFiDr8.js","_app/immutable/chunks/C4V13fvH.js","_app/immutable/chunks/DGPz1MEv.js"];
export const stylesheets = ["_app/immutable/assets/app.FusquUiL.css","_app/immutable/assets/4.CulbuUHA.css"];
export const fonts = [];
