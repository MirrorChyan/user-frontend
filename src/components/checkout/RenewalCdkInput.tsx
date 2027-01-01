"use client";

import styles from "@/components/layout/flow.module.css";

import AppDialog from "@/components/AppDialog";
import { Accordion, AccordionItem, Button, Input } from "@heroui/react";
import { useTranslations } from "next-intl";
import { RefreshCw } from "lucide-react";
import { forwardRef, useCallback, useImperativeHandle, useState } from "react";
import { CLIENT_BACKEND } from "@/app/requests/misc";
import { isTransferredCdk } from "@/lib/utils/payment";

interface RenewalCdkInputProps {
  value: string;
  onChange: (value: string) => void;
}

export interface RenewalCdkInputRef {
  validate: () => Promise<boolean>;
}

interface CdkValidationResult {
  isValid: boolean;
  ec: number;
  error?: string;
}

const RenewalCdkInput = forwardRef<RenewalCdkInputRef, RenewalCdkInputProps>(
  ({ value, onChange }, ref) => {
    const t = useTranslations("Checkout");
    const transfer = useTranslations("Transmission");

    const [errorModalOpen, setErrorModalOpen] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const performValidation = async (cdk: string): Promise<CdkValidationResult> => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10_000);
      try {
        const query = new URLSearchParams({ cdk });
        const response = await fetch(`${CLIENT_BACKEND}/api/billing/order/query?${query}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const { ec, data } = await response.json();
        if (ec === 200) {
          if (isTransferredCdk(cdk, data)) {
            return { isValid: false, ec, error: transfer("transferredCdk") };
          }
          return { isValid: true, ec };
        }

        return { isValid: false, ec };
      } catch (error) {
        console.error("CDK validation error:", error);
        return { isValid: false, ec: 0 };
      } finally {
        clearTimeout(timeout);
      }
    };

    // 暴露验证方法给父组件
    useImperativeHandle(ref, () => ({
      validate: async () => {
        if (!value) {
          return true; // 空值视为有效（可选字段）
        }

        // 两次下单之间可能已转出，每次付款前重新确认。
        const result = await performValidation(value);

        if (result.isValid) {
          return true;
        }

        // 显示错误 Modal
        const errorMsg = result.ec === 404 ? t("cdkInvalid") : t("cdkCheckError");
        setErrorMessage(result.error ?? errorMsg);
        setErrorModalOpen(true);
        return false;
      },
    }));

    const handleCloseErrorModal = useCallback(() => {
      setErrorModalOpen(false);
      setErrorMessage("");
    }, []);

    return (
      <div className={styles.renewal}>
        <Accordion className="px-0">
          <AccordionItem
            key="renewal"
            aria-label={t("renewalTitle")}
            title={
              <span className="flex items-center gap-2 text-(--mc-accent)">
                <RefreshCw className="size-4 shrink-0" />
                {t("renewalTitle")}
              </span>
            }
            classNames={{
              title: "text-base",
              trigger: "min-h-11 py-2",
              content: "pt-2 pb-1",
            }}
          >
            <Input
              aria-label={t("oldCdkPlaceholder")}
              placeholder={t("oldCdkPlaceholder")}
              value={value}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck="false"
              onChange={e => onChange(e.target.value.trim())}
              classNames={{ input: "text-base", inputWrapper: styles.inputWrapper }}
            />
          </AccordionItem>
        </Accordion>

        <AppDialog
          size="md"
          open={errorModalOpen}
          title={t("cdkValidationError")}
          onClose={handleCloseErrorModal}
          dismissable
        >
          <p>{errorMessage}</p>
          <Button className={`${styles.primary} mt-3`} onPress={handleCloseErrorModal}>
            {t("confirmButton")}
          </Button>
        </AppDialog>
      </div>
    );
  }
);

RenewalCdkInput.displayName = "RenewalCdkInput";

export default RenewalCdkInput;
