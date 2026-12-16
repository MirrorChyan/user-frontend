"use client";

import { Fragment, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import {
  MagnifyingGlassIcon,
  Squares2X2Icon,
  CubeIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
} from "@heroicons/react/24/outline";

import type { ProjectCardProps } from "@/components/ProjectCard";
import ProjectCardView from "@/components/ProjectCardView";
import { DEPENDENCIES_TYPE_ID, GAME_TOOLS_TYPE_ID } from "@/lib/utils/project";
import { supportedSystems, systemLabel } from "@/lib/utils/projectPlatform";
import ProjectCardB from "./ProjectCardB";
import styles from "./design-b.module.css";

const PAGE_SIZE = 30;

export default function ProjectsCatalogB({ projects }: { projects: ProjectCardProps[] }) {
  const b = useTranslations("LayoutB");
  const p = useTranslations("Projects");
  const d = useTranslations("Download");
  const params = useSearchParams();
  const rid = params.get("rid");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [system, setSystem] = useState("all");
  const [page, setPage] = useState(
    () =>
      Math.floor(
        Math.max(
          0,
          projects.findIndex(project => project.resource === rid)
        ) / PAGE_SIZE
      ) + 1
  );
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return projects.filter(
      project =>
        (category === "all" || project.type_id === category) &&
        (!term ||
          `${project.name} ${project.resource} ${project.desc}`
            .toLocaleLowerCase()
            .includes(term)) &&
        (system === "all" ||
          supportedSystems(project.support).some(value => value === system || value === "any"))
    );
  }, [projects, query, category, system]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const activePage = Math.min(page, pages);
  const pageNumbers = [...new Set([1, activePage - 1, activePage, activePage + 1, pages])]
    .filter(value => value >= 1 && value <= pages)
    .sort((left, right) => left - right);
  const visible = filtered.slice((activePage - 1) * PAGE_SIZE, activePage * PAGE_SIZE);
  const categories = [
    { id: "all", label: b("allProjects") },
    { id: GAME_TOOLS_TYPE_ID, label: b("applicationProjects") },
    { id: DEPENDENCIES_TYPE_ID, label: p("dependencies") },
  ];
  const heading = categories.find(item => item.id === category)?.label;
  const reset = () => {
    setQuery("");
    setCategory("all");
    setSystem("all");
    setPage(1);
  };
  const changePage = (next: number) => {
    setPage(next);
    document.getElementById("catalog-heading")?.scrollIntoView({ block: "start" });
  };
  return (
    <section className={styles.catalog}>
      <div className={styles.categories} role="group" aria-label={p("categories")}>
        {categories.map(item => (
          <button
            key={item.id}
            type="button"
            aria-pressed={category === item.id}
            onClick={() => {
              setCategory(item.id);
              setPage(1);
            }}
          >
            {item.id === DEPENDENCIES_TYPE_ID ? <CubeIcon /> : <Squares2X2Icon />}
            {item.label}
            <span>
              {item.id === "all"
                ? projects.length
                : projects.filter(project => project.type_id === item.id).length}
            </span>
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
              onChange={event => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />
          </label>
        </form>
        <label className={styles.systemFilter}>
          <span>{d("os")}</span>
          <select
            value={system}
            aria-label={p("filterSystem")}
            onChange={event => {
              setSystem(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">{p("allSystems")}</option>
            {["windows", "macos", "linux", "android"].map(value => (
              <option key={value} value={value}>
                {systemLabel(value, p("genericResource"))}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className={styles.catalogHeading}>
        <h2 id="catalog-heading">
          {heading} <span>{filtered.length}</span>
        </h2>
        <span aria-live="polite">
          {query || system !== "all"
            ? p("resultsCount", { count: filtered.length })
            : p("defaultOrder")}
        </span>
      </div>
      {filtered.length ? (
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
      {filtered.length > 0 && (
        <nav className={styles.pagination} aria-label={p("pagination")}>
          <span aria-live="polite">
            {p("showing", {
              start: (activePage - 1) * PAGE_SIZE + 1,
              end: Math.min(activePage * PAGE_SIZE, filtered.length),
              total: filtered.length,
            })}
          </span>
          <div className={styles.paginationControls}>
            <button
              type="button"
              className={styles.pageStep}
              aria-label={p("previousPage")}
              disabled={activePage <= 1}
              onClick={() => changePage(activePage - 1)}
            >
              <ArrowLeftIcon />
              {p("previousPage")}
            </button>
            <div className={styles.pageNumbers}>
              {pageNumbers.map((number, index) => (
                <Fragment key={number}>
                  {index > 0 && number - pageNumbers[index - 1] > 1 && (
                    <span className={styles.pageGap} aria-hidden="true">
                      …
                    </span>
                  )}
                  <button
                    type="button"
                    aria-label={p("pageNumber", { page: number })}
                    aria-current={number === activePage ? "page" : undefined}
                    onClick={() => changePage(number)}
                  >
                    {number}
                  </button>
                </Fragment>
              ))}
            </div>
            <span className={styles.mobilePage} aria-live="polite">
              {activePage}
              <small> / {pages}</small>
            </span>
            <button
              type="button"
              className={`${styles.pageStep} ${styles.nextPage}`}
              aria-label={p("nextPage")}
              disabled={activePage >= pages}
              onClick={() => changePage(activePage + 1)}
            >
              {p("nextPage")}
              <ArrowRightIcon />
            </button>
          </div>
        </nav>
      )}
    </section>
  );
}
