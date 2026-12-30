import { getTranslations } from "next-intl/server";
import {
  ArrowsRightLeftIcon,
  ChatBubbleLeftRightIcon,
  KeyIcon,
  CreditCardIcon,
} from "@heroicons/react/24/outline";

import { QQGroupAnchor } from "@/components/QQGroupLink";
import { Link } from "@/i18n/routing";
import styles from "./design-c.module.css";

export default async function ShortcutsC({ showSubscribe = false }: { showSubscribe?: boolean }) {
  const t = await getTranslations("GetStart");
  const layout = await getTranslations("Layout");
  const p = await getTranslations("Projects");
  return (
    <nav className={styles.shortcuts} aria-label={p("shortcuts")}>
      {showSubscribe && (
        <Link href="/get-start">
          <CreditCardIcon /> {layout("subscribe")}
        </Link>
      )}
      <Link href="/get-key">
        <KeyIcon /> {layout("lookup")}
      </Link>
      <Link href="/transfer">
        <ArrowsRightLeftIcon /> {layout("transfer")}
      </Link>
      <QQGroupAnchor>
        <ChatBubbleLeftRightIcon /> {t("discussion")}
      </QQGroupAnchor>
    </nav>
  );
}
