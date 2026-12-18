import { Fragment } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeftIcon, ArrowRightIcon } from "@heroicons/react/24/outline";

import type { useProjectCatalog } from "@/hooks/useProjectCatalog";
import { cn } from "@/lib/utils/css";

export default function ProjectPagination({
  pagination,
  styles,
  onChange,
}: {
  pagination: ReturnType<typeof useProjectCatalog>["pagination"];
  styles: Record<string, string>;
  onChange: (page: number) => void;
}) {
  const p = useTranslations("Projects");
  const { activePage, pages, start, end, total } = pagination;
  const pageNumbers = [...new Set([1, activePage - 1, activePage, activePage + 1, pages])]
    .filter(value => value >= 1 && value <= pages)
    .sort((left, right) => left - right);
  return (
    <nav className={styles.pagination} aria-label={p("pagination")}>
      <span aria-live="polite">{p("showing", { start, end, total })}</span>
      <div className={styles.paginationControls}>
        <button
          type="button"
          className={styles.pageStep}
          aria-label={p("previousPage")}
          disabled={activePage <= 1}
          onClick={() => onChange(activePage - 1)}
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
                onClick={() => onChange(number)}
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
          className={cn(styles.pageStep, styles.nextPage)}
          aria-label={p("nextPage")}
          disabled={activePage >= pages}
          onClick={() => onChange(activePage + 1)}
        >
          {p("nextPage")}
          <ArrowRightIcon />
        </button>
      </div>
    </nav>
  );
}
