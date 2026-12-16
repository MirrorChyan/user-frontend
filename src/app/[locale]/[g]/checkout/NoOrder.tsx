import styles from "@/components/design-c/flow.module.css";
import { Button } from "@heroui/react";
import { ArrowLeft, ReceiptText } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/routing";

export default function NoOrder({ unavailable }: { unavailable: boolean }) {
  const t = useTranslations("Checkout");
  const router = useRouter();
  return (
    <div className={styles.center}>
      <div className={`${styles.formCard} text-center`}>
        <div className={styles.formIcon}>
          <ReceiptText />
        </div>
        <h1 className={styles.title}>{t(unavailable ? "checkoutTitle" : "invalidOrder")}</h1>
        <p className={styles.description}>
          {t(unavailable ? "planUnavailable" : "incompleteOrder")}
        </p>
        <Button onPress={() => router.push("/get-start")} className={`${styles.primary} mt-6`}>
          <ArrowLeft />
          {t("backToPlans")}
        </Button>
      </div>
    </div>
  );
}
