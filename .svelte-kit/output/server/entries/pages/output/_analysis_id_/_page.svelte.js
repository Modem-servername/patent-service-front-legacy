import { V as attr, $ as bind_props } from "../../../../chunks/index2.js";
import { N as Nav } from "../../../../chunks/Nav.js";
import { c as ssr_context, e as escape_html } from "../../../../chunks/context.js";
import "clsx";
import "@sveltejs/kit/internal";
import "../../../../chunks/exports.js";
import "../../../../chunks/utils.js";
import "@sveltejs/kit/internal/server";
import "../../../../chunks/state.svelte.js";
function onDestroy(fn) {
  /** @type {SSRContext} */
  ssr_context.r.on_destroy(fn);
}
function _page($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let analysisDetails;
    let data = $$props["data"];
    let analysisData = null;
    let isDeleting = false;
    onDestroy(() => {
    });
    analysisDetails = analysisData?.result_json?.analysis;
    analysisDetails?.potentially_matching_companies?.[0];
    $$renderer2.push(`<div class="page-wrapper svelte-1nswbqf">`);
    Nav($$renderer2);
    $$renderer2.push(`<!----> <main class="page-container svelte-1nswbqf"><header class="page-header svelte-1nswbqf"><div class="header-title svelte-1nswbqf"><h1 class="svelte-1nswbqf">분석 결과</h1> <p class="svelte-1nswbqf">분석 ID: ${escape_html(data.analysisId)}</p></div> <div class="header-actions svelte-1nswbqf"><button class="delete-analysis-button svelte-1nswbqf"${attr("disabled", isDeleting, true)}><span class="material-symbols-rounded">delete</span> 삭제</button> <a href="/input" class="new-analysis-button svelte-1nswbqf"><span class="material-symbols-rounded">add</span> 새 분석</a></div></header> `);
    {
      $$renderer2.push("<!--[-->");
      $$renderer2.push(`<div class="card status-card svelte-1nswbqf"><div class="spinner svelte-1nswbqf"></div> <h2 class="svelte-1nswbqf">데이터 불러오는 중...</h2> <p class="svelte-1nswbqf">잠시만 기다려주세요.</p></div>`);
    }
    $$renderer2.push(`<!--]--></main></div>`);
    bind_props($$props, { data });
  });
}
export {
  _page as default
};
