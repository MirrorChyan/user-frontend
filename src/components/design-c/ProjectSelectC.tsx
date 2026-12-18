"use client";

import { CheckIcon } from "@heroicons/react/20/solid";
import { useTranslations } from "next-intl";

import type { ProjectSelectProps } from "@/components/ProjectCard";
import { systemLabel } from "@/lib/utils/projectPlatform";
import { normalizeOs } from "@/lib/utils/support";
import SelectC from "./SelectC";
import styles from "./controls.module.css";

export default function ProjectSelectC({ field, formatLabel, ...props }: ProjectSelectProps) {
  const { label, placeholder, options, value } = props;
  const p = useTranslations("Projects");
  const filter = field === "filter";

  function optionLabel(option: string) {
    if (filter && option === "all") return p("allSystems");
    if (filter || field === "system") {
      return systemLabel(normalizeOs(option), p("genericResource"));
    }
    return formatLabel ? formatLabel(option) : option;
  }

  // 只有一个选项时沿用原生禁用态，键盘可以直接跳过。
  if (options.length < 2) {
    return (
      <label className={styles.fixed}>
        <span className={styles.label}>{label}</span>
        <select className={styles.value} disabled value={value}>
          <option value={value}>{value ? optionLabel(value) : placeholder}</option>
        </select>
        {value && <CheckIcon className={styles.confirmed} />}
      </label>
    );
  }

  return <SelectC {...props} filter={filter} formatLabel={optionLabel} />;
}
