import { X as attr_class, V as attr } from "../../../chunks/index2.js";
import { N as Nav } from "../../../chunks/Nav.js";
import "@sveltejs/kit/internal";
import "../../../chunks/exports.js";
import "../../../chunks/utils.js";
import "@sveltejs/kit/internal/server";
import "../../../chunks/state.svelte.js";
import { e as escape_html } from "../../../chunks/context.js";
function _page($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let analysisMode = "single";
    let singleType = "id";
    let patentId = "";
    let selectedModel = "gpt-5";
    let isLoading = false;
    let followupQuestionPrompt = "";
    $$renderer2.push(`<div class="page-wrapper svelte-rx1dtf">`);
    Nav($$renderer2);
    $$renderer2.push(`<!----> <main class="page-container svelte-rx1dtf"><header class="page-header svelte-rx1dtf"><h1 class="svelte-rx1dtf">특허 분석 입력</h1> <p class="svelte-rx1dtf">분석할 대상의 종류를 선택하고 파일을 업로드하세요.</p></header> <div class="card svelte-rx1dtf">`);
    {
      $$renderer2.push("<!--[!-->");
    }
    $$renderer2.push(`<!--]--> <div class="mode-toggle-container svelte-rx1dtf"><button${attr_class("mode-toggle-button svelte-rx1dtf", void 0, { "active": analysisMode === "single" })}><span class="material-symbols-rounded svelte-rx1dtf">description</span> 침해 사례 탐색</button> <button${attr_class("mode-toggle-button svelte-rx1dtf", void 0, { "active": analysisMode === "comparison" })}><span class="material-symbols-rounded svelte-rx1dtf">compare_arrows</span> 비교 분석</button></div> <div class="input-group svelte-rx1dtf" style="margin-bottom: 2rem;"><label for="model-select" class="input-label svelte-rx1dtf">분석 모델</label> <div class="select-wrapper svelte-rx1dtf">`);
    $$renderer2.select(
      {
        id: "model-select",
        name: "model",
        value: selectedModel,
        class: ""
      },
      ($$renderer3) => {
        $$renderer3.option({ value: "gpt-5" }, ($$renderer4) => {
          $$renderer4.push(`GPT-5`);
        });
        $$renderer3.option({ value: "gpt-5-mini" }, ($$renderer4) => {
          $$renderer4.push(`GPT-5 mini`);
        });
        $$renderer3.option({ value: "gpt-5.1" }, ($$renderer4) => {
          $$renderer4.push(`GPT-5.1`);
        });
      },
      "svelte-rx1dtf"
    );
    $$renderer2.push(`</div></div> <div class="input-group svelte-rx1dtf" style="margin-bottom: 2.5rem;"><label for="followup-prompt-textarea" class="input-label svelte-rx1dtf">추가 프롬프트</label> <textarea id="followup-prompt-textarea" rows="6" placeholder="예: 선행 기술과 비교하여 다음 특허의 신규성, 진보성을 평가해주세요." class="svelte-rx1dtf">`);
    const $$body = escape_html(followupQuestionPrompt);
    if ($$body) {
      $$renderer2.push(`${$$body}`);
    }
    $$renderer2.push(`</textarea></div> `);
    {
      $$renderer2.push("<!--[!-->");
      $$renderer2.push(`<div class="toggle-container svelte-rx1dtf"><button${attr_class("toggle-button svelte-rx1dtf", void 0, { "active": singleType === "id" })}>특허 ID</button> <button${attr_class("toggle-button svelte-rx1dtf", void 0, { "active": singleType === "pdf" })}>PDF 파일</button></div> <form class="input-form svelte-rx1dtf"><input type="hidden" name="analysisMode" value="single"/> <input type="hidden" name="singleType"${attr("value", singleType)}/> <input type="hidden" name="model"${attr("value", selectedModel)}/> <input type="hidden" name="followupQuestionPrompt"${attr("value", followupQuestionPrompt)}/> `);
      {
        $$renderer2.push("<!--[-->");
        $$renderer2.push(`<div class="input-group svelte-rx1dtf"><label for="patent-id" class="input-label svelte-rx1dtf">분석할 특허 ID</label> <input type="text" id="patent-id" name="patentId" placeholder="예: KR1020220012345"${attr("value", patentId)} class="svelte-rx1dtf"/></div>`);
      }
      $$renderer2.push(`<!--]--> <button type="submit" class="submit-button svelte-rx1dtf"${attr("disabled", isLoading, true)}>`);
      {
        $$renderer2.push("<!--[!-->");
        $$renderer2.push(`분석 시작`);
      }
      $$renderer2.push(`<!--]--></button></form>`);
    }
    $$renderer2.push(`<!--]--></div></main></div>`);
  });
}
export {
  _page as default
};
