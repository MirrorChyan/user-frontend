"use client";

import { ReactNode } from "react";
import styles from "@/components/design-c/flow.module.css";
import { Modal, ModalBody, ModalContent, ModalHeader, ModalProps } from "@heroui/react";

type AppDialogProps = {
  open: boolean;
  title?: ReactNode;
  children: ReactNode;
  /** 传入时显示右上角的关闭按钮 */
  onClose?: () => void;
  /** 是否允许点击遮罩或按 Esc 关闭；支付过程中的弹窗应关闭此项，避免误触 */
  dismissable?: boolean;
  size?: ModalProps["size"];
};

/** 全站统一的居中弹窗外壳 */
export default function AppDialog({
  open,
  title,
  children,
  onClose,
  dismissable = false,
  size = "xl",
}: AppDialogProps) {
  const closable = !!onClose;

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      isDismissable={closable && dismissable}
      isKeyboardDismissDisabled={!closable || !dismissable}
      hideCloseButton={!closable}
      backdrop="opaque"
      size={size}
      placement="center"
      scrollBehavior="inside"
      classNames={{
        wrapper: styles.dialogViewport,
        base: `${styles.dialog} max-sm:mx-3 max-sm:max-h-[calc(100%-2rem)]`,
        header: styles.dialogHeader,
        body: styles.dialogBody,
        closeButton: styles.dialogClose,
      }}
    >
      <ModalContent>
        {title && <ModalHeader>{title}</ModalHeader>}
        <ModalBody>{children}</ModalBody>
      </ModalContent>
    </Modal>
  );
}
