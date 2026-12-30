"use client";

import { useRef, type MouseEvent } from "react";
import { useTranslations } from "next-intl";
import { MagnifyingGlassIcon, ArrowRightIcon } from "@heroicons/react/24/outline";
import { XCircleIcon } from "@heroicons/react/20/solid";

import type { ProjectCardProps } from "@/components/ProjectCard";
import ProjectCardView from "@/components/ProjectCardView";
import ProjectPagination from "@/components/ProjectPagination";
import { PROJECT_SYSTEMS, useProjectCatalog } from "@/hooks/useProjectCatalog";
import ProjectCardC from "./ProjectCardC";
import ProjectSelectC from "./ProjectSelectC";
import styles from "./catalog.module.css";
import controls from "./controls.module.css";

const downloadClassNames = {
  intro: styles.downloadIntro,
  cdk: controls.input,
  disclaimer: styles.disclaimer,
};

export default function ProjectsCatalogC({ projects }: { projects: ProjectCardProps[] }) {
  const layout = useTranslations("Layout");
  const c = useTranslations("LayoutC");
  const p = useTranslations("Projects");
  const searchInput = useRef<HTMLInputElement>(null);
  const {
    filters: { query, category, system },
    categories,
    hasFilter,
    updateFilters,
    reset,
    visible,
    total,
    setPage,
    pagination,
  } = useProjectCatalog(projects);

  const clearFilters = (event: MouseEvent<HTMLButtonElement>) => {
    reset();
    // 仅键盘激活时恢复焦点，触屏清除筛选不弹出软键盘。
    if (event.detail === 0) searchInput.current?.focus();
  };

  const changePage = (next: number) => {
    setPage(next);
    const catalog = document.getElementById("catalog");
    catalog?.focus({ preventScroll: true });
    catalog?.scrollIntoView({ block: "start" });
  };
  return (
    <section id="catalog" className={styles.catalog} tabIndex={-1} aria-label={layout("projects")}>
      <div className={styles.toolbar}>
        <div className={styles.categories} role="group" aria-label={p("categories")}>
          {categories.map(item => (
            <button
              key={item.id}
              type="button"
              aria-pressed={category === item.id}
              onClick={() => updateFilters({ category: item.id })}
            >
              {item.label}
              <span>{item.count}</span>
            </button>
          ))}
        </div>
        {/* 独立 form：Chromium 会把页面上所有无 form 的输入框视为同一表单，
            搜索框会被当成下载弹窗 CDK 密码框的用户名而被浏览器自动填充。
            method="dialog" 在没有 <dialog> 祖先时提交为空操作，防止 hydrate 前回车触发原生 GET
            提交而丢失 URL 上的 rid / download 等参数 */}
        <form
          role="search"
          method="dialog"
          className={styles.searchForm}
          onSubmit={event => event.preventDefault()}
        >
          <label className={styles.search}>
            <MagnifyingGlassIcon />
            <input
              ref={searchInput}
              type="search"
              autoComplete="off"
              aria-label={c("search")}
              placeholder={c("search")}
              value={query}
              onChange={event => updateFilters({ query: event.target.value })}
            />
          </label>
          {query && (
            <button
              type="button"
              aria-label={p("clearSearch")}
              className={styles.clearSearch}
              onClick={event => {
                updateFilters({ query: "" });
                if (event.detail === 0) searchInput.current?.focus();
              }}
            >
              <XCircleIcon />
            </button>
          )}
        </form>
        <ProjectSelectC
          field="filter"
          label={p("filterSystem")}
          options={["all", ...PROJECT_SYSTEMS]}
          value={system}
          onChange={system => updateFilters({ system })}
        />
      </div>
      <div className={hasFilter ? styles.results : "sr-only"}>
        <span aria-live="polite">
          {hasFilter ? p("resultsCount", { count: total }) : p("defaultOrder")}
        </span>
        {hasFilter && total > 0 && (
          <button type="button" onClick={clearFilters}>
            {p("clearFilters")}
          </button>
        )}
      </div>
      {total ? (
        <div className={styles.grid}>
          <ProjectCardView
            projects={visible}
            appearance={ProjectCardC}
            downloadSelect={ProjectSelectC}
            downloadClassNames={downloadClassNames}
          />
        </div>
      ) : (
        <div className={styles.empty}>
          <MagnifyingGlassIcon />
          <h2>{p("noResults")}</h2>
          <p>{p("noResultsHint")}</p>
          <button type="button" onClick={clearFilters}>
            {p("clearFilters")}
            <ArrowRightIcon />
          </button>
        </div>
      )}
      {pagination.pages > 1 && (
        <ProjectPagination pagination={pagination} styles={styles} onChange={changePage} />
      )}
    </section>
  );
}
