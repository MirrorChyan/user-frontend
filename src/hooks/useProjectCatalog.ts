"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import type { ProjectCardProps } from "@/components/ProjectCard";
import { DEPENDENCIES_TYPE_ID, GAME_TOOLS_TYPE_ID } from "@/lib/utils/project";
import { supportedSystems } from "@/lib/utils/projectPlatform";

const PAGE_SIZE = 30;
const initialFilters = { query: "", category: "all", system: "all" };
export const PROJECT_SYSTEMS = ["windows", "macos", "linux", "android"];

export function useProjectCatalog(projects: ProjectCardProps[], layout: "LayoutB" | "LayoutC") {
  const t = useTranslations(layout);
  const p = useTranslations("Projects");
  const rid = useSearchParams().get("rid");
  const [filters, setFilters] = useState(initialFilters);
  const { query, category, system } = filters;
  const [page, setPage] = useState(() => {
    const index = projects.findIndex(project => project.resource === rid);
    return Math.floor(Math.max(0, index) / PAGE_SIZE) + 1;
  });

  const updateFilters = (changes: Partial<typeof initialFilters>) => {
    setFilters(current => ({ ...current, ...changes }));
    setPage(1);
  };
  const reset = () => updateFilters(initialFilters);
  const hasFilter = Boolean(query || system !== "all" || category !== "all");
  const categories = [
    { id: "all", label: t("allProjects"), count: projects.length },
    {
      id: GAME_TOOLS_TYPE_ID,
      label: t("applicationProjects"),
      count: projects.filter(project => project.type_id === GAME_TOOLS_TYPE_ID).length,
    },
    {
      id: DEPENDENCIES_TYPE_ID,
      label: p("dependencies"),
      count: projects.filter(project => project.type_id === DEPENDENCIES_TYPE_ID).length,
    },
  ];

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
  const start = (activePage - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);
  const total = filtered.length;
  return {
    filters,
    categories,
    hasFilter,
    updateFilters,
    reset,
    visible,
    total,
    setPage,
    pagination: { activePage, pages, start: start + 1, end: start + visible.length, total },
  };
}
