"use client";

import { Select, SelectItem } from "@heroui/react";
import { ChevronUpDownIcon } from "@heroicons/react/20/solid";
import { useId } from "react";

import styles from "./controls.module.css";

interface SelectCProps {
  name?: string;
  label: string;
  placeholder?: string;
  options: (string | { value: string; label: string })[];
  formatLabel?: (value: string) => string;
  value: string;
  onChange: (value: string) => void;
  filter?: boolean;
  disabled?: boolean;
}

export default function SelectC({
  name,
  label,
  placeholder,
  options,
  formatLabel,
  value,
  onChange,
  filter,
  disabled,
}: SelectCProps) {
  // 预渲染时给触发按钮和标签提供水合前后一致的关联。
  const id = useId();
  return (
    <Select
      id={id}
      name={name}
      label={label}
      labelPlacement="outside-top"
      placeholder={placeholder}
      isDisabled={disabled}
      // 长项目名会换行，不能用虚拟列表的固定行高。
      isVirtualized={false}
      selectedKeys={value ? [value] : []}
      onChange={({ target }) => {
        // 再次点选当前项只收起菜单，保留原值。
        if (target.value && target.value !== value) onChange(target.value);
      }}
      selectorIcon={<ChevronUpDownIcon />}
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
      {options.map(option =>
        typeof option === "string" ? (
          <SelectItem key={option}>{formatLabel ? formatLabel(option) : option}</SelectItem>
        ) : (
          <SelectItem key={option.value}>{option.label}</SelectItem>
        )
      )}
    </Select>
  );
}
