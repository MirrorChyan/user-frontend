"use client";

import { Select, SelectItem } from "@heroui/react";
import { ChevronDownIcon } from "@heroicons/react/20/solid";
import { useId } from "react";

/** 外观全部由调用方的样式决定。菜单挂在 body 上，menu 的样式要自己带上配色变量。 */
export interface StyledSelectClassNames {
  base: string;
  trigger: string;
  label?: string;
  value: string;
  chevron: string;
  menu: string;
  option: string;
  check: string;
}

interface StyledSelectProps {
  label: string;
  hideLabel?: boolean;
  placeholder?: string;
  options: string[];
  formatLabel?: (value: string) => string;
  value: string;
  onChange: (value: string) => void;
  classNames: StyledSelectClassNames;
}

export default function StyledSelect({
  label,
  hideLabel,
  placeholder,
  options,
  formatLabel,
  value,
  onChange,
  classNames,
}: StyledSelectProps) {
  // 固定 id，让触发按钮和标签的关联在水合前后一致
  const id = useId();
  return (
    <Select
      id={id}
      label={label}
      labelPlacement="outside-top"
      placeholder={placeholder}
      selectedKeys={value ? [value] : []}
      onChange={({ target }) => {
        // 再次点选当前项只收起菜单，保留原值。
        if (target.value && target.value !== value) onChange(target.value);
      }}
      selectorIcon={<ChevronDownIcon />}
      classNames={{
        base: classNames.base,
        trigger: classNames.trigger,
        innerWrapper: "p-0",
        label: hideLabel ? "sr-only absolute p-0" : classNames.label,
        value: classNames.value,
        selectorIcon: classNames.chevron,
        popoverContent: classNames.menu,
        listbox: "p-0",
      }}
      popoverProps={{ offset: 6, dialogProps: { "aria-label": label } }}
      listboxProps={{
        itemClasses: { base: classNames.option, selectedIcon: classNames.check },
      }}
    >
      {options.map(option => (
        <SelectItem key={option}>{formatLabel ? formatLabel(option) : option}</SelectItem>
      ))}
    </Select>
  );
}
