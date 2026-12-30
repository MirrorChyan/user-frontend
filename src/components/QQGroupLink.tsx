import type { ReactNode } from "react";

export interface QQGroupProps {
  text: string;
}

export default function QQGroupLink({ text }: QQGroupProps) {
  return (
    <QQGroupAnchor className="inline-flex min-h-11 items-center text-(--mc-accent) hover:underline">
      {text}
    </QQGroupAnchor>
  );
}

export function QQGroupAnchor({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <a href="/qq-group" target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}
