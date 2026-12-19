"use client";

import { useTranslations } from "next-intl";
import {
  MagnifyingGlassIcon,
  Squares2X2Icon,
  CubeIcon,
  ArrowRightIcon,
} from "@heroicons/react/24/outline";

import type { ProjectCardProps } from "@/components/ProjectCard";
import ProjectCardView from "@/components/ProjectCardView";
import ProjectPagination from "@/components/ProjectPagination";
import { PROJECT_SYSTEMS, useProjectCatalog } from "@/hooks/useProjectCatalog";
import { DEPENDENCIES_TYPE_ID } from "@/lib/utils/project";
import { systemLabel } from "@/lib/utils/projectPlatform";
import StyledSelect from "@/components/StyledSelect";
import ProjectCardB from "./ProjectCardB";
import styles from "./design-b.module.css";

const filterSelectClassNames = {
  base: styles.filterField,
  trigger: styles.filterTrigger,
  value: styles.filterValue,
  chevron: styles.filterChevron,
  menu: styles.filterMenu,
  option: styles.filterOption,
  check: styles.filterCheck,
};

export default function ProjectsCatalogB({ projects }: { projects: ProjectCardProps[] }) {
  const b = useTranslations("LayoutB");
  const p = useTranslations("Projects");
  const d = useTranslations("Download");
  const {
    filters: { query, category, system },
    categories,
    updateFilters,
    reset,
    visible,
    total,
    setPage,
    pagination,
  } = useProjectCatalog(projects, "LayoutB");
  const heading = categories.find(item => item.id === category)?.label;
  const changePage = (next: number) => {
    setPage(next);
    document.getElementById("catalog-heading")?.scrollIntoView({ block: "start" });
  };
  return (
    <section>
      <div className={styles.categories} role="group" aria-label={p("categories")}>
        {categories.map(item => (
          <button
            key={item.id}
            type="button"
            aria-pressed={category === item.id}
            onClick={() => updateFilters({ category: item.id })}
          >
            {item.id === DEPENDENCIES_TYPE_ID ? <CubeIcon /> : <Squares2X2Icon />}
            {item.label}
            <span>{item.count}</span>
          </button>
        ))}
      </div>
      <div className={styles.catalogToolbar}>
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
              aria-label={b("search")}
              placeholder={b("search")}
              value={query}
              onChange={event => updateFilters({ query: event.target.value })}
            />
          </label>
        </form>
        <div className={styles.systemFilter}>
          <span aria-hidden="true">{d("os")}</span>
          <StyledSelect
            label={p("filterSystem")}
            hideLabel
            options={["all", ...PROJECT_SYSTEMS]}
            formatLabel={value =>
              value === "all" ? p("allSystems") : systemLabel(value, p("genericResource"))
            }
            value={system}
            onChange={value => updateFilters({ system: value })}
            classNames={filterSelectClassNames}
          />
        </div>
      </div>
      <div className={styles.catalogHeading}>
        <h2 id="catalog-heading">
          {heading} <span>{total}</span>
        </h2>
        <span aria-live="polite">
          {query || system !== "all" ? p("resultsCount", { count: total }) : p("defaultOrder")}
        </span>
      </div>
      {total ? (
        <div className={styles.projectGrid}>
          <ProjectCardView projects={visible} appearance={ProjectCardB} />
        </div>
      ) : (
        <div className={styles.empty}>
          <MagnifyingGlassIcon />
          <h3>{p("noResults")}</h3>
          <p>{p("noResultsHint")}</p>
          <button type="button" onClick={reset}>
            {p("clearFilters")}
            <ArrowRightIcon />
          </button>
        </div>
      )}
      {total > 0 && (
        <ProjectPagination pagination={pagination} styles={styles} onChange={changePage} />
      )}
    </section>
  );
}
