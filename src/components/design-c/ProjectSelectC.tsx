"use client";

import { Select, SelectItem } from "@heroui/react";
import { CheckIcon, ChevronDownIcon } from "@heroicons/react/20/solid";
import { useTranslations } from "next-intl";
import { useId } from "react";

import type { ProjectSelectProps } from "@/components/ProjectCard";
import { systemLabel } from "@/lib/utils/projectPlatform";
import { normalizeOs } from "@/lib/utils/support";
import styles from "./projectControls.module.css";

export default function ProjectSelectC(props: ProjectSelectProps) {
  const { field, label, placeholder, options, formatLabel, value, onChange } = props;
  const p = useTranslations("Projects");
  // 目录筛选器会预渲染，给触发按钮和标签提供水合前后一致的关联。
  const id = useId();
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

  return (
    <Select
      id={id}
      label={label}
      labelPlacement="outside-top"
      placeholder={placeholder}
      selectedKeys={value ? [value] : []}
      onChange={({ target }) => {
        // 再次点选当前项只收起菜单，保留已经选好的系统和架构。
        if (target.value && target.value !== value) onChange(target.value);
      }}
      selectorIcon={<ChevronDownIcon />}
      classNames={{
        base: filter ? styles.filter : styles.field,
        trigger: styles.trigger,
        innerWrapper: styles.inner,
        label: filter ? "sr-only absolute p-0" : styles.label,
        value: styles.value,
        selectorIcon: styles.chevron,
        popoverContent: styles.menu,
        listbox: styles.list,
      }}
      popoverProps={{ offset: 6, dialogProps: { "aria-label": label } }}
      listboxProps={{
        itemClasses: { base: styles.option, title: styles.title, selectedIcon: styles.check },
      }}
    >
      {options.map(option => (
        <SelectItem key={option}>{optionLabel(option)}</SelectItem>
      ))}
    </Select>
  );
}
