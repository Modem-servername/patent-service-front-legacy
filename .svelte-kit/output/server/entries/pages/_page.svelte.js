import { W as ensure_array_like, X as attr_class } from "../../chunks/index2.js";
/* empty css               */
import "@sveltejs/kit/internal";
import "../../chunks/exports.js";
import "../../chunks/utils.js";
import { e as escape_html } from "../../chunks/context.js";
import "clsx";
import "@sveltejs/kit/internal/server";
import "../../chunks/state.svelte.js";
function _page($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    const features = [
      {
        title: "특허 선별",
        description: "AI 기반의 의미론적 연관성 분석을 통해 수천 건의 특허를 신속하게 필터링하여 관련성 높은 핵심 자산을 식별합니다."
      },
      {
        title: "특허 요약 및 침해 분석",
        description: "방대한 기술 문서를 임원 보고용 요약본으로 변환하고, 잠재적인 특허 침해 요소를 자동으로 탐지합니다."
      },
      {
        title: "선행 기술 조사",
        description: "특허 출원 전, 과거 데이터를 심층적으로 분석하여 귀하의 아이디어가 진정으로 독창적인지 확인합니다."
      }
    ];
    $$renderer2.push(`<main class="main svelte-1uha8ag"><div class="main-container svelte-1uha8ag"><div class="main-left svelte-1uha8ag"><h1 class="svelte-1uha8ag">Patent Service</h1></div> <div class="main-right svelte-1uha8ag"><div class="description svelte-1uha8ag"><h2 class="svelte-1uha8ag">특허 관리 및 분석을 위한 원스톱 솔루션</h2> <p class="svelte-1uha8ag">저희 서비스를 통해 복잡한 특허 데이터를 손쉽게 관리하고, 심층적인 분석을 통해 비즈니스
					인사이트를 발견하세요.</p></div> <button class="login-button svelte-1uha8ag">서비스 시작하기</button></div></div> `);
    {
      $$renderer2.push("<!--[!-->");
    }
    $$renderer2.push(`<!--]--> <section class="features svelte-1uha8ag"><!--[-->`);
    const each_array = ensure_array_like(features);
    for (let i = 0, $$length = each_array.length; i < $$length; i++) {
      let feature = each_array[i];
      $$renderer2.push(`<div${attr_class("feature-card svelte-1uha8ag", void 0, { "active": i === 1 })}><h3 class="svelte-1uha8ag">${escape_html(feature.title)}</h3> <p class="svelte-1uha8ag">${escape_html(feature.description)}</p></div>`);
    }
    $$renderer2.push(`<!--]--></section></main>`);
  });
}
export {
  _page as default
};
