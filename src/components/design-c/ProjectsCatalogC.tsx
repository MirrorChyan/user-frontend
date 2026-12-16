"use client";

import { useTranslations } from "next-intl";
import { MagnifyingGlassIcon, ChevronDownIcon, ArrowRightIcon } from "@heroicons/react/24/outline";

import type { ProjectCardProps } from "@/components/ProjectCard";
import ProjectCardView from "@/components/ProjectCardView";
import ProjectPagination from "@/components/ProjectPagination";
import { PROJECT_SYSTEMS, useProjectCatalog } from "@/hooks/useProjectCatalog";
import { systemLabel } from "@/lib/utils/projectPlatform";
import ProjectCardC from "./ProjectCardC";
import styles from "./catalog.module.css";

export default function ProjectsCatalogC({ projects }: { projects: ProjectCardProps[] }) {
  const layout = useTranslations("Layout");
  const c = useTranslations("LayoutC");
  const p = useTranslations("Projects");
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
  } = useProjectCatalog(projects, "LayoutC");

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
              type="search"
              autoComplete="off"
              aria-label={c("search")}
              placeholder={c("search")}
              value={query}
              onChange={event => updateFilters({ query: event.target.value })}
            />
          </label>
        </form>
        <label className={styles.systemFilter}>
          <select
            value={system}
            aria-label={p("filterSystem")}
            onChange={event => updateFilters({ system: event.target.value })}
          >
            <option value="all">{p("allSystems")}</option>
            {PROJECT_SYSTEMS.map(value => (
              <option key={value} value={value}>
                {systemLabel(value, p("genericResource"))}
              </option>
            ))}
          </select>
          <ChevronDownIcon />
        </label>
      </div>
      <div className={hasFilter ? styles.results : "sr-only"}>
        <span aria-live="polite">
          {hasFilter ? p("resultsCount", { count: total }) : p("defaultOrder")}
        </span>
        {hasFilter && total > 0 && (
          <button type="button" onClick={reset}>
            {p("clearFilters")}
          </button>
        )}
      </div>
      {total ? (
        <div className={styles.grid}>
          <ProjectCardView projects={visible} appearance={ProjectCardC} />
        </div>
      ) : (
        <div className={styles.empty}>
          <MagnifyingGlassIcon />
          <h2>{p("noResults")}</h2>
          <p>{p("noResultsHint")}</p>
          <button type="button" onClick={reset}>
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
