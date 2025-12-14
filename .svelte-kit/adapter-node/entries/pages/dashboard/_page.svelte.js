import { Y as store_get, V as attr, X as attr_class, Z as unsubscribe_stores, W as ensure_array_like, _ as stringify } from "../../../chunks/index2.js";
import { N as Nav } from "../../../chunks/Nav.js";
import { g as goto } from "../../../chunks/client.js";
import { g as getContext, e as escape_html } from "../../../chunks/context.js";
import "clsx";
import "@sveltejs/kit/internal";
import "../../../chunks/exports.js";
import "../../../chunks/utils.js";
import "@sveltejs/kit/internal/server";
import "../../../chunks/state.svelte.js";
const getStores = () => {
  const stores$1 = getContext("__svelte__");
  return {
    /** @type {typeof page} */
    page: {
      subscribe: stores$1.page.subscribe
    },
    /** @type {typeof navigating} */
    navigating: {
      subscribe: stores$1.navigating.subscribe
    },
    /** @type {typeof updated} */
    updated: stores$1.updated
  };
};
const page = {
  subscribe(fn) {
    const store = getStores().page;
    return store.subscribe(fn);
  }
};
function _page($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    var $$store_subs;
    let isRefreshing = false;
    let cancellingId = null;
    let deletingId = null;
    let isLoading = true;
    let error = null;
    const API_BASE_URL = "https://trishest36.kro.kr:27223";
    let tasks = [];
    let stats = { total: 0, completed: 0, processing: 0 };
    let currentPage = 1;
    let totalPages = 1;
    let limit = 10;
    let search = "";
    let type = "all";
    let sort = "date_desc";
    const formatRelativeTime = (dateString) => {
      const date = new Date(dateString);
      const now = /* @__PURE__ */ new Date();
      const seconds = Math.round((now.getTime() - date.getTime()) / 1e3);
      const minutes = Math.round(seconds / 60);
      const hours = Math.round(minutes / 60);
      const days = Math.round(hours / 24);
      if (seconds < 60) return `${seconds}초 전`;
      if (minutes < 60) return `${minutes}분 전`;
      if (hours < 24) return `${hours}시간 전`;
      return `${days}일 전`;
    };
    const fetchDashboardData = async () => {
      const token = localStorage.getItem("access_token");
      if (!token) {
        goto();
        return;
      }
      isLoading = true;
      error = null;
      try {
        const statsResponse = await fetch(`${API_BASE_URL}/requests?limit=50`, { headers: { Authorization: `Bearer ${token}` } });
        if (statsResponse.ok) {
          const statsData = await statsResponse.json();
          const processingCount = statsData.requests.filter((r) => r.status === "pending" || r.status === "processing").length;
          const completedCount = statsData.requests.filter((r) => r.status === "completed").length;
          stats = {
            total: statsData.requests.length,
            completed: completedCount,
            processing: processingCount
          };
        }
        const allItemsResponse = await fetch(`${API_BASE_URL}/requests?limit=1000`, { headers: { Authorization: `Bearer ${token}` } });
        if (!allItemsResponse.ok) throw new Error("Failed to load analysis history.");
        const allItemsData = await allItemsResponse.json();
        const allTasks = allItemsData.requests.map((req) => {
          let title = "Unknown Analysis";
          if (req.input_type === "patent_number" && req.patent_number) {
            title = `특허 ID 분석: ${req.patent_number}`;
          } else if (req.input_type === "pdf_upload" && req.filename) {
            title = `PDF 분석: ${req.filename}`;
          }
          let frontendStatus = "failed";
          if (req.status === "pending" || req.status === "processing") frontendStatus = "analyzing";
          else if (req.status === "completed") frontendStatus = "done";
          else if (req.status === "failed") frontendStatus = "failed";
          else if (req.status === "cancelled") frontendStatus = "cancelled";
          return {
            id: req.request_id,
            title,
            patentId: req.patent_number,
            date: req.created_at,
            status: frontendStatus,
            analysis_mode: req.analysis_mode || "single"
          };
        });
        let processedTasks = allTasks;
        if (type !== "all") processedTasks = processedTasks.filter((t) => t.analysis_mode === type);
        if (search) {
          const term = search.toLowerCase();
          processedTasks = processedTasks.filter((t) => t.title.toLowerCase().includes(term) || t.patentId && t.patentId.toLowerCase().includes(term));
        }
        processedTasks.sort((a, b) => {
          const dateA = new Date(a.date).getTime();
          const dateB = new Date(b.date).getTime();
          return sort === "date_asc" ? dateA - dateB : dateB - dateA;
        });
        const totalItems = processedTasks.length;
        totalPages = Math.ceil(totalItems / limit) || 1;
        const startIndex = (currentPage - 1) * limit;
        tasks = processedTasks.slice(startIndex, startIndex + limit);
      } catch (e) {
        console.error(e);
        error = "데이터를 불러오는 중 오류가 발생했습니다.";
      } finally {
        isLoading = false;
      }
    };
    const buildUrl = (page2) => {
      const params = new URLSearchParams();
      params.set("page", page2.toString());
      if (search) params.set("search", search);
      if (type) params.set("type", type);
      if (sort) params.set("sort", sort);
      return `?${params.toString()}`;
    };
    {
      const urlParams = store_get($$store_subs ??= {}, "$page", page).url.searchParams;
      currentPage = Number(urlParams.get("page") ?? "1");
      search = urlParams.get("search") ?? "";
      type = urlParams.get("type") ?? "all";
      sort = urlParams.get("sort") ?? "date_desc";
      if (typeof localStorage !== "undefined") {
        fetchDashboardData();
      }
    }
    $$renderer2.push(`<div class="page-wrapper svelte-x1i5gj">`);
    Nav($$renderer2);
    $$renderer2.push(`<!----> <main class="page-container svelte-x1i5gj"><header class="page-header svelte-x1i5gj"><div class="header-title svelte-x1i5gj"><h1 class="svelte-x1i5gj">대시보드</h1> <p class="svelte-x1i5gj">진행중이거나 완료된 분석 작업을 확인하고 관리하세요.</p></div> <div class="header-actions svelte-x1i5gj"><button class="refresh-button svelte-x1i5gj"${attr(
      "disabled",
      // Re-render components that use formatRelativeTime
      // Update every minute
      // --- URL Builder for Pagination ---
      isRefreshing,
      true
    )}><span${attr_class("material-symbols-rounded svelte-x1i5gj", void 0, { "spin": isRefreshing })}>refresh</span> 새로고침</button> <a href="/input" class="new-analysis-button svelte-x1i5gj"><span class="material-symbols-rounded">add</span> 새 분석</a></div></header> <div class="stats-grid svelte-x1i5gj"><div class="stat-card svelte-x1i5gj"><h3 class="svelte-x1i5gj">총 분석 (최근 50건)</h3> <span class="stat-number svelte-x1i5gj">${escape_html(stats.total)}</span></div> <div class="stat-card svelte-x1i5gj"><h3 class="svelte-x1i5gj">완료</h3> <span class="stat-number green svelte-x1i5gj">${escape_html(stats.completed)}</span></div> <div class="stat-card svelte-x1i5gj"><h3 class="svelte-x1i5gj">진행중</h3> <span class="stat-number blue svelte-x1i5gj">${escape_html(stats.processing)}</span></div></div> <section class="filter-section"><form method="GET" class="filter-form svelte-x1i5gj"><div class="search-group svelte-x1i5gj"><span class="material-symbols-rounded svelte-x1i5gj">search</span> <input type="search" name="search" placeholder="특허 ID 또는 파일명으로 검색..."${attr("value", search)} class="svelte-x1i5gj"/></div> <div class="select-group svelte-x1i5gj"><label for="type-filter" class="svelte-x1i5gj">분석 종류</label> <select name="type" id="type-filter" class="svelte-x1i5gj">`);
    $$renderer2.option({ value: "all", selected: type === "all" }, ($$renderer3) => {
      $$renderer3.push(`전체`);
    });
    $$renderer2.option({ value: "single", selected: type === "single" }, ($$renderer3) => {
      $$renderer3.push(`침해 분석`);
    });
    $$renderer2.option({ value: "comparison", selected: type === "comparison" }, ($$renderer3) => {
      $$renderer3.push(`비교 분석`);
    });
    $$renderer2.push(`</select></div> <div class="select-group svelte-x1i5gj"><label for="sort-filter" class="svelte-x1i5gj">정렬</label> <select name="sort" id="sort-filter" class="svelte-x1i5gj">`);
    $$renderer2.option({ value: "date_desc", selected: sort === "date_desc" }, ($$renderer3) => {
      $$renderer3.push(`최신순`);
    });
    $$renderer2.option({ value: "date_asc", selected: sort === "date_asc" }, ($$renderer3) => {
      $$renderer3.push(`오래된순`);
    });
    $$renderer2.push(`</select></div> <button type="submit" class="search-submit-button svelte-x1i5gj"><span class="material-symbols-rounded">search</span> <span>검색</span></button></form></section> <section class="recent-activity-section"><div class="card svelte-x1i5gj">`);
    if (isLoading) {
      $$renderer2.push("<!--[-->");
      $$renderer2.push(`<div class="empty-state svelte-x1i5gj">데이터를 불러오는 중...</div>`);
    } else {
      $$renderer2.push("<!--[!-->");
      if (error) {
        $$renderer2.push("<!--[-->");
        $$renderer2.push(`<div class="empty-state error-state svelte-x1i5gj">${escape_html(error)}</div>`);
      } else {
        $$renderer2.push("<!--[!-->");
        $$renderer2.push(`<div class="activity-list">`);
        const each_array = ensure_array_like(tasks);
        if (each_array.length !== 0) {
          $$renderer2.push("<!--[-->");
          for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
            let task = each_array[$$index];
            const relativeTime = formatRelativeTime(task.date);
            $$renderer2.push(`<div class="activity-item svelte-x1i5gj"><div class="activity-icon svelte-x1i5gj"><span class="material-symbols-rounded">description</span></div> <div class="activity-content svelte-x1i5gj"><span class="activity-title svelte-x1i5gj">${escape_html(task.title)}</span> <span class="activity-meta svelte-x1i5gj">`);
            if (task.patentId) {
              $$renderer2.push("<!--[-->");
              $$renderer2.push(`${escape_html(task.patentId)} •`);
            } else {
              $$renderer2.push("<!--[!-->");
            }
            $$renderer2.push(`<!--]--> ${escape_html(relativeTime)}</span></div> <div class="activity-status">`);
            if (task.status === "done") {
              $$renderer2.push("<!--[-->");
              $$renderer2.push(`<span class="status-chip done svelte-x1i5gj">완료</span>`);
            } else {
              $$renderer2.push("<!--[!-->");
              if (task.status === "failed") {
                $$renderer2.push("<!--[-->");
                $$renderer2.push(`<span class="status-chip failed svelte-x1i5gj">실패</span>`);
              } else {
                $$renderer2.push("<!--[!-->");
                if (task.status === "analyzing") {
                  $$renderer2.push("<!--[-->");
                  $$renderer2.push(`<span class="status-chip analyzing svelte-x1i5gj">진행중</span>`);
                } else {
                  $$renderer2.push("<!--[!-->");
                  if (task.status === "cancelled") {
                    $$renderer2.push("<!--[-->");
                    $$renderer2.push(`<span class="status-chip cancelled svelte-x1i5gj">취소됨</span>`);
                  } else {
                    $$renderer2.push("<!--[!-->");
                  }
                  $$renderer2.push(`<!--]-->`);
                }
                $$renderer2.push(`<!--]-->`);
              }
              $$renderer2.push(`<!--]-->`);
            }
            $$renderer2.push(`<!--]--></div> <div class="activity-actions svelte-x1i5gj">`);
            if (task.status === "analyzing") {
              $$renderer2.push("<!--[-->");
              $$renderer2.push(`<button class="cancel-button svelte-x1i5gj"${attr("disabled", cancellingId === task.id, true)}>`);
              if (cancellingId === task.id) {
                $$renderer2.push("<!--[-->");
                $$renderer2.push(`<span class="material-symbols-rounded spin svelte-x1i5gj">progress_activity</span> 취소 중...`);
              } else {
                $$renderer2.push("<!--[!-->");
                $$renderer2.push(`<span class="material-symbols-rounded">cancel</span> 분석 취소`);
              }
              $$renderer2.push(`<!--]--></button>`);
            } else {
              $$renderer2.push("<!--[!-->");
              $$renderer2.push(`<button class="delete-icon-button svelte-x1i5gj"${attr("disabled", deletingId === task.id, true)} title="삭제">`);
              if (deletingId === task.id) {
                $$renderer2.push("<!--[-->");
                $$renderer2.push(`<span class="material-symbols-rounded spin svelte-x1i5gj">progress_activity</span>`);
              } else {
                $$renderer2.push("<!--[!-->");
                $$renderer2.push(`<span class="material-symbols-rounded">delete</span>`);
              }
              $$renderer2.push(`<!--]--></button> <a${attr("href", `/output/${stringify(task.id)}`)} class="output-button svelte-x1i5gj"><span>결과 보기</span><span class="material-symbols-rounded">chevron_right</span></a>`);
            }
            $$renderer2.push(`<!--]--></div></div>`);
          }
        } else {
          $$renderer2.push("<!--[!-->");
          $$renderer2.push(`<div class="empty-state svelte-x1i5gj">활동 기록이 없습니다.</div>`);
        }
        $$renderer2.push(`<!--]--></div>`);
      }
      $$renderer2.push(`<!--]-->`);
    }
    $$renderer2.push(`<!--]--></div></section> `);
    if (!error && tasks.length > 0) {
      $$renderer2.push("<!--[-->");
      $$renderer2.push(`<nav class="pagination-nav svelte-x1i5gj"><a${attr("href", buildUrl(currentPage - 1))} class="page-link svelte-x1i5gj"${attr("aria-disabled", currentPage <= 1)}>이전</a> `);
      if (totalPages) {
        $$renderer2.push("<!--[-->");
        $$renderer2.push(`<span class="page-info svelte-x1i5gj">${escape_html(currentPage)} / ${escape_html(totalPages)}</span>`);
      } else {
        $$renderer2.push("<!--[!-->");
        $$renderer2.push(`<span class="page-info svelte-x1i5gj">Page ${escape_html(currentPage)}</span>`);
      }
      $$renderer2.push(`<!--]--> <a${attr("href", buildUrl(currentPage + 1))} class="page-link svelte-x1i5gj"${attr("aria-disabled", totalPages ? currentPage >= totalPages : tasks.length < limit)}>다음</a></nav>`);
    } else {
      $$renderer2.push("<!--[!-->");
    }
    $$renderer2.push(`<!--]--></main></div>`);
    if ($$store_subs) unsubscribe_stores($$store_subs);
  });
}
export {
  _page as default
};
