"use client";

import styles from "@/components/design-c/flow.module.css";

import { useMemo, useRef, useState, type ComponentType } from "react";
import {
  Button,
  Input,
  Link,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Tooltip,
  useDisclosure,
} from "@heroui/react";
import { stringToColor } from "@/lib/utils";
import { useLocale, useTranslations } from "next-intl";
import { addToast } from "@heroui/toast";
import { CLIENT_BACKEND } from "@/app/requests/misc";
import { ArrowTopRightOnSquareIcon, EyeIcon, EyeSlashIcon } from "@heroicons/react/16/solid";
import { detectPlatform, isInAppBrowser } from "@/lib/utils/browserDetection";
import {
  findSupportOption,
  matchSupportSelection,
  parseSupportOptions,
  resolveDownloadPlatform,
  type SupportOption,
} from "@/lib/utils/support";
import { copyText } from "@/lib/utils/clipboard";
import { DownloadStatus } from "@/components/DownloadModalWrapper";

export interface ProjectCardProps {
  type_id: string;
  resource: string;
  name: string;
  desc: string;
  url?: string;
  image?: string;
  support: string[];
  download: boolean;
  showModal?: boolean;
  osParam?: string | null;
  archParam?: string | null;
  channelParam?: string | null;
}

/**
 * 替换默认卡片外观的组件，自行渲染卡片外框；下载弹窗等交互仍由 ProjectCard 负责。
 * 由调用方传入，ProjectCard 本身不依赖任何实验外观的代码和样式
 */
export type ProjectCardAppearance = ComponentType<{
  project: ProjectCardProps;
  avatarText: string;
  onOpen: () => void;
}>;

function DownloadSelect({
  label,
  placeholder,
  options,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  options: { label: string; value: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className={styles.downloadSelect}>
      <span>{label}</span>
      <select
        value={options.some(option => option.value === value) ? value : ""}
        disabled={options.length < 2}
        onChange={event => onChange(event.target.value)}
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

type LatestDownloadResult =
  | { status: "ok"; url: string; version: string }
  | { status: "error"; code: number; msg: string }
  | { status: "noUrl"; msg: string };

async function fetchLatestDownload(
  resource: string,
  query: URLSearchParams
): Promise<LatestDownloadResult> {
  const response = await fetch(
    `${CLIENT_BACKEND}/api/resources/${encodeURIComponent(resource)}/latest?${query}`
  );
  const { code, msg, data } = await response.json();
  if (code !== 0) {
    return { status: "error", code, msg };
  }
  if (!data.url) {
    return { status: "noUrl", msg };
  }
  return { status: "ok", url: data.url, version: data.version_name };
}

type SelectionParams = Pick<
  ProjectCardProps,
  "showModal" | "osParam" | "archParam" | "channelParam"
>;

function getInitialSelection(
  options: SupportOption[],
  { showModal, osParam, archParam, channelParam }: SelectionParams
) {
  // 取解析后的首项，避免带 rid 前缀的条目被 split("-") 拆错
  const first = options[0];
  let channel = first?.channel ?? "";
  let os = first?.os === "any" ? "" : (first?.os ?? "");
  let arch = first?.arch === "any" ? "" : (first?.arch ?? "");

  // URL 参数只对被 rid 命中、即将自动打开的卡片生效
  if (showModal) {
    if (channelParam != null) {
      channel = channelParam;
    }
    if (osParam != null) {
      os = osParam;
    }
    if (archParam != null) {
      arch = archParam;
    } else if (osParam != null) {
      // URL 中指定了 os 但没有 arch 参数时，清空 arch 以避免残留不匹配的默认值
      arch = "";
    }
  }

  const fromUrl = showModal && (osParam != null || archParam != null);
  if (!fromUrl) {
    const matched = matchSupportSelection(options, channel, detectPlatform());
    if (matched) {
      os = matched.os;
      arch = matched.arch;
    }
  }

  return { channel, os, arch };
}

function findScrollContainer(element: HTMLElement, boundary: HTMLElement) {
  for (let node = element.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    const scrollable = overflowY === "auto" || overflowY === "scroll";
    if (scrollable && node.scrollHeight > node.clientHeight) return node;
    if (node === boundary) break;
  }
  return null;
}

// 软键盘弹出后弹窗随可视区域变矮，HeroUI 不会把正在输入的 CDK 滚回可见范围。
// 仅在弹窗变矮且 CDK 输入区聚焦、显示不完整时滚动，收起键盘时保留用户的滚动位置。
function keepCdkVisible(field: HTMLDivElement | null) {
  const dialog = field?.closest<HTMLElement>("[role=dialog]");
  if (!field || !dialog) return;

  let previousHeight = dialog.clientHeight;
  const observer = new ResizeObserver(() => {
    const height = dialog.clientHeight;
    const shrank = height < previousHeight;
    previousHeight = height;
    if (!shrank || !field.matches(":focus-within")) return;

    // 可视高度不足时滚动的是整个弹窗而不是正文，所以按实际的滚动容器计算。
    const scroller = findScrollContainer(field, dialog);
    if (!scroller) return;

    // 可见范围取滚动容器与 visualViewport 的交集，页面缩放或平移时也成立。
    const box = scroller.getBoundingClientRect();
    const viewport = window.visualViewport;
    const top = viewport ? Math.max(box.top, viewport.offsetTop) : box.top;
    const bottom = viewport
      ? Math.min(box.bottom, viewport.offsetTop + viewport.height)
      : box.bottom;
    if (bottom <= top) return;

    const rect = field.getBoundingClientRect();
    if (rect.top >= top && rect.bottom <= bottom) return;

    // 用平滑滚动衔接 react-aria 在键盘弹出时发起的滚动，避免中途瞬移。
    scroller.scrollTo({
      top: scroller.scrollTop + rect.top - top - (bottom - top - rect.height) / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  });
  observer.observe(dialog);
  return () => observer.disconnect();
}

export default function ProjectCard({
  appearance: Card,
  ...props
}: ProjectCardProps & { appearance?: ProjectCardAppearance }) {
  const {
    name,
    desc,
    image,
    url,
    support,
    resource,
    download,
    showModal,
    osParam,
    archParam,
    channelParam,
  } = props;

  const avatarBgColor = useMemo(() => stringToColor(name), [name]);
  const avatarText = useMemo(() => name.charAt(0).toUpperCase(), [name]);

  // 被 URL 中 rid 命中的卡片直接打开下载弹窗
  const { isOpen, onOpen, onClose } = useDisclosure({ defaultOpen: showModal });

  const locale = useLocale();

  const supportOptions = useMemo(() => parseSupportOptions(support), [support]);

  // 初始选中项只在首次渲染时计算。选项只在弹窗里展示，弹窗不参与服务端渲染，
  // 因此客户端按 UA 算出的值与服务端不同也不会导致水合不一致
  const [initialSelection] = useState(() =>
    getInitialSelection(supportOptions, { showModal, osParam, archParam, channelParam })
  );
  const [channel, setChannel] = useState(initialSelection.channel);
  const [os, setOs] = useState(initialSelection.os);
  const [arch, setArch] = useState(initialSelection.arch);

  const [cdk, setCdk] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [downloadStarted, setDownloadStarted] = useState(false);
  const dialogBody = useRef<HTMLDivElement>(null);
  const [isLoadingAnimation, setIsLoadingAnimation] = useState(false);
  const [version, setVersion] = useState("");
  const [downloadUrl, setDownloadUrl] = useState("");
  // 自动打开下载是否成功，失败(被拦截或 App 内置浏览器)时引导用户手动下载
  const [autoDownloaded, setAutoDownloaded] = useState(false);
  const [inAppBrowser, setInAppBrowser] = useState(false);
  // 复制失败时展示分享链接，供用户手动复制
  const [shareUrl, setShareUrl] = useState("");

  const t = useTranslations("Download");
  const p = useTranslations("Projects");
  const common = useTranslations("Common");

  const availableChannel = useMemo(() => {
    return [...new Set(supportOptions.map(item => item.channel))];
  }, [supportOptions]);

  // 只有一个具体选项(非 any)时锁定为该值，不允许展开选择
  const lockedValue = (items: { value: string }[]) =>
    items.length === 1 && items[0].value !== "any" ? items[0].value : null;

  // 空字符串即 any：下拉里有 any 时，未选择视为选中 any
  const orAny = (value: string, items: { value: string }[]) =>
    value === "" && items.some(item => item.value === "any") ? "any" : value;

  const lockedChannel = availableChannel.length === 1 ? availableChannel[0] : null;
  const selectedChannel = lockedChannel ?? channel;

  const availableOS = useMemo(() => {
    if (!selectedChannel) return [];
    return [
      ...new Set(
        supportOptions.filter(item => item.channel === selectedChannel).map(item => item.os)
      ),
    ].map(item => ({
      label: item,
      value: item,
    }));
  }, [selectedChannel, supportOptions]);

  const lockedOs = lockedValue(availableOS);
  const selectedOs = orAny(lockedOs ?? os, availableOS);

  const renderFixedSelect = (value: { value: string }[]) => {
    return !(value.length === 0 || (value.length === 1 && value[0].value === "any"));
  };

  const availableArch = useMemo(() => {
    if (!selectedChannel) return [];
    // OS 全为 "any" 时 os 状态保持空字符串，此时用 "any" 作为过滤值
    const effectiveOs = !renderFixedSelect(availableOS) ? "any" : selectedOs;
    if (!effectiveOs) return [];
    return [
      ...new Set(
        supportOptions
          .filter(item => item.channel === selectedChannel && item.os === effectiveOs)
          .map(item => item.arch)
      ),
    ].map(item => ({
      label: item,
      value: item,
    }));
  }, [selectedChannel, supportOptions, selectedOs, availableOS]);

  const lockedArch = lockedValue(availableArch);
  const selectedArch = orAny(lockedArch ?? arch, availableArch);

  const updateUrlParams = (newChannel: string, newOs: string, newArch: string) => {
    if (typeof window === "undefined") return;
    const s = new URLSearchParams(window.location.search);
    if (s.has("rid")) {
      if (newChannel) {
        s.set("channel", newChannel);
      } else {
        s.delete("channel");
      }
      if (newOs) {
        s.set("os", newOs);
      } else {
        s.delete("os");
      }
      if (newArch) {
        s.set("arch", newArch);
      } else {
        s.delete("arch");
      }
      window.history.replaceState(null, "", `${window.location.pathname}?${s}`);
    }
  };

  const handleChannelChange = (value: string) => {
    setChannel(value);
    setOs("");
    setArch("");
    updateUrlParams(value, "", "");
  };

  const handleOSChange = (value: string) => {
    setOs(value);
    setArch("");
    updateUrlParams(selectedChannel, value, "");
  };

  const handleArchChange = (value: string) => {
    setArch(value);
    updateUrlParams(selectedChannel, selectedOs, value);
  };

  // 互斥的状态
  const [loading, setLoading] = useState<{
    loading: boolean;
    type?: "Share" | "Download";
  }>({
    loading: false,
  });

  const queryUrl = async (type: "Share" | "Download") => {
    if (!selectedChannel) {
      addToast({
        description: t("noChannel"),
        color: "warning",
      });
      return;
    }
    if (renderFixedSelect(availableOS) && selectedOs === "") {
      addToast({
        description: t("noOs"),
        color: "warning",
      });
      return;
    }
    if (renderFixedSelect(availableArch) && selectedArch === "") {
      addToast({
        description: t("noArch"),
        color: "warning",
      });
      return;
    }
    if (!cdk) {
      addToast({
        description: t("noCDKey"),
        color: "warning",
      });
      return;
    }
    // 根据当前选择的 channel、os、arch 找到对应的 supportOption，获取其 rid 和下载用的系统、架构
    const currentOption = findSupportOption(
      supportOptions,
      selectedChannel,
      selectedOs,
      selectedArch
    );
    // 如果 supportOption 中有自定义的 rid，使用它；否则使用原始的 resource
    const targetResource = currentOption?.rid || resource;
    const target = resolveDownloadPlatform(currentOption, selectedOs, selectedArch);

    const query = new URLSearchParams({
      os: target.os,
      arch: target.arch,
      channel: selectedChannel,
      cdk: cdk.trim(),
      user_agent: "mirrorchyan_web",
    });

    setLoading({ loading: true, type });
    const result = await fetchLatestDownload(targetResource, query).catch((error: unknown) => {
      console.error(error);
      return null;
    });
    setLoading({ loading: false, type });

    if (!result) {
      addToast({ description: common("networkError"), color: "danger" });
      return;
    }
    if (result.status === "error") {
      // code 为 1 时直接展示后端返回的信息，其余错误码使用本地化文案
      addToast({
        description: result.code === 1 ? result.msg : t(result.code.toString()),
        color: "warning",
      });
      return;
    }
    if (result.status === "noUrl") {
      addToast({ description: result.msg, color: "danger" });
      return;
    }

    setVersion(result.version);
    return result.url;
  };

  const handleShare = async () => {
    const url = await queryUrl("Share");
    if (!url) {
      return;
    }
    const downloadKey = url.substring(url.lastIndexOf("/") + 1);
    const link = `${window.location.origin}/${locale}/projects/?${new URLSearchParams({
      source: `dlshare-${resource}`,
      download: downloadKey,
    })}`;

    // 接口返回后已失去用户激活，Safari/iOS 可能拒绝写入剪贴板，此时展示链接让用户手动复制
    if (await copyText(link)) {
      setShareUrl("");
      addToast({
        description: t("shared"),
        color: "primary",
      });
    } else {
      setShareUrl(link);
    }
    console.log(
      `shared key ${downloadKey} for ${name} tuple: ${selectedOs}-${selectedArch}-${selectedChannel}${cdk ? ` cdk: ${cdk}` : ""}`
    );
  };

  const handleDownload = async () => {
    const url = await queryUrl("Download");
    if (!url) {
      return;
    }

    // App 内置浏览器会拦截下载；其他浏览器在 await 之后打开新窗口也可能被拦截
    const inApp = isInAppBrowser();
    const opened = !inApp && window.open(url, "_blank") !== null;

    setDownloadUrl(new URL(url, window.location.href).href);
    setInAppBrowser(inApp);
    setAutoDownloaded(opened);
    // 切换内容时原按钮会卸载，让焦点留在弹窗内，键盘仍可按 Esc 退出。
    dialogBody.current?.focus();
    setDownloadStarted(true);
    if (!opened) {
      return;
    }
    setIsLoadingAnimation(true);

    // 糊点安慰剂)
    setTimeout(() => {
      setIsLoadingAnimation(false);
    }, 1000);
  };

  const openModal = () => {
    if (!download) {
      addToast({
        variant: "solid",
        description: p
          .rich("onlyInternalUpdate", {
            name,
          })
          ?.toString(),
        color: "secondary",
      });
      return;
    }
    onOpen();
    if (!showModal) {
      const s = new URLSearchParams(window.location.search);
      s.set("rid", resource);
      if (selectedOs) {
        s.set("os", selectedOs);
      }
      if (selectedArch) {
        s.set("arch", selectedArch);
      }
      if (selectedChannel) {
        s.set("channel", selectedChannel);
      }
      window.history.replaceState(null, "", `${window.location.pathname}?${s}`);
    }
  };

  const onModalClose = () => {
    onClose();
    const s = new URLSearchParams(window.location.search);
    s.delete("rid");
    // URLSearchParams.size 在 Chrome 113 / Safari 17 以下不存在
    if (s.toString() === "") {
      window.history.replaceState(null, "", window.location.pathname);
    } else {
      window.history.replaceState(null, "", `${window.location.pathname}?${s}`);
    }

    setDownloadStarted(false);
    setIsLoadingAnimation(false);
    setShareUrl("");
  };

  return (
    // 自定义外观自带卡片外框，这一层用 contents 不生成盒子，避免影响网格布局
    <div
      className={
        Card
          ? "contents"
          : "group dark:hover:shadow-primary-500/30 relative transform cursor-pointer overflow-hidden rounded-lg border border-gray-100 bg-gradient-to-br from-white to-gray-50 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-gray-600 dark:from-gray-800 dark:to-gray-900"
      }
      onClick={Card ? undefined : openModal}
    >
      {Card ? (
        <Card project={props} avatarText={avatarText} onOpen={openModal} />
      ) : (
        <>
          {url && (
            <div className="absolute top-2 right-2 z-10">
              <Tooltip
                content={<span className="px-1 py-2">{p("openProjectHomepage")}</span>}
                showArrow={true}
                placement="top"
              >
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={e => e.stopPropagation()}
                  className="flex h-8 w-8 items-center justify-center transition-colors duration-200"
                >
                  <ArrowTopRightOnSquareIcon className="group-hover:text-primary-600 dark:group-hover:text-primary-400 h-4 w-4 text-gray-600 dark:text-gray-300" />
                </a>
              </Tooltip>
            </div>
          )}
          <div className="flex p-4">
            {image ? (
              <div
                className="relative mr-4 flex-shrink-0 overflow-hidden rounded-md bg-gray-50 shadow-sm dark:bg-gray-700"
                style={{ width: "80px", height: "80px" }}
              >
                <img
                  src={image}
                  alt={name}
                  className="h-full w-full rounded-md object-cover opacity-90 transition-transform duration-500 ease-in-out group-hover:scale-105 group-hover:opacity-100"
                />
              </div>
            ) : (
              <div
                className="relative mr-4 flex flex-shrink-0 items-center justify-center overflow-hidden rounded-md text-2xl font-bold text-white shadow-sm"
                style={{
                  width: "80px",
                  height: "80px",
                  backgroundColor: avatarBgColor,
                }}
              >
                {avatarText}
              </div>
            )}
            <div className="flex flex-col justify-center">
              <h3 className="group-hover:text-primary-600 dark:group-hover:text-primary-400 text-lg font-semibold text-gray-900 transition-colors duration-300 dark:text-white">
                {name}
              </h3>
            </div>
          </div>
          <div className="mt-3.5 px-4 pb-4">
            <p className="text-sm text-gray-600 transition-colors duration-300 group-hover:text-gray-800 dark:text-gray-300 dark:group-hover:text-gray-200">
              {desc}
            </p>
          </div>
        </>
      )}
      <Modal
        isDismissable={false}
        isOpen={isOpen}
        onOpenChange={open => {
          if (open) {
            onOpen();
          } else {
            onModalClose();
          }
        }}
        aria-label={`${t("download")} ${name}`}
        backdrop="opaque"
        size="2xl"
        placement="center"
        scrollBehavior="inside"
        classNames={{
          wrapper: `${styles.dialogViewport} sm:items-center`,
          base: `${styles.dialog} max-sm:mx-3 max-sm:my-2 max-sm:max-h-[calc(100%-1rem)]`,
          header: styles.dialogHeader,
          body: styles.dialogBody,
          closeButton: styles.dialogClose,
        }}
      >
        <ModalContent>
          <>
            {/* 下载开始后没有标题，不渲染标题栏，避免留下带分隔线的空白区域 */}
            {!downloadStarted && (
              <ModalHeader className="flex flex-col gap-1">{`${t("download")} ${name}`}</ModalHeader>
            )}
            <ModalBody ref={dialogBody} tabIndex={-1}>
              {downloadStarted ? (
                <DownloadStatus
                  title={
                    isLoadingAnimation
                      ? t("downloading")
                      : autoDownloaded
                        ? t("downloadStarted", { name, version })
                        : t("downloadReady", { name, version })
                  }
                  loading={isLoadingAnimation}
                  autoDownloaded={autoDownloaded}
                  url={downloadUrl}
                  inAppBrowser={inAppBrowser}
                  newTab
                />
              ) : (
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    {image ? (
                      <img
                        src={image}
                        alt=""
                        width={64}
                        height={64}
                        className="size-16 shrink-0 rounded-2xl bg-(--a-soft) object-cover"
                      />
                    ) : (
                      <span
                        className="grid size-16 shrink-0 place-items-center rounded-2xl bg-(--a-tint) text-2xl font-semibold text-(--a-accent)"
                        aria-hidden="true"
                      >
                        {avatarText}
                      </span>
                    )}
                    <div className="min-w-0 self-center text-sm leading-relaxed wrap-anywhere">
                      <p>{desc}</p>
                      {url && (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={e => e.stopPropagation()}
                          className="inline-flex min-h-11 items-center gap-1 text-balance text-(--a-accent) hover:underline"
                        >
                          <ArrowTopRightOnSquareIcon className="size-4 shrink-0" />
                          {p("openProjectHomepage")}
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <DownloadSelect
                      label={t("channel")}
                      placeholder={t("noChannel")}
                      value={selectedChannel}
                      options={availableChannel.map(value => ({ label: t(value), value }))}
                      onChange={handleChannelChange}
                    />
                    {renderFixedSelect(availableOS) && (
                      <DownloadSelect
                        label={t("system")}
                        placeholder={t("noOs")}
                        value={selectedOs}
                        options={availableOS}
                        onChange={handleOSChange}
                      />
                    )}
                    {renderFixedSelect(availableArch) && (
                      <DownloadSelect
                        label={t("arch")}
                        placeholder={t("noArch")}
                        value={selectedArch}
                        options={availableArch}
                        onChange={handleArchChange}
                      />
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:gap-3">
                    <div ref={keepCdkVisible} className="min-w-0 flex-1">
                      <Input
                        label="CDK"
                        placeholder={t("noCDKey")}
                        value={cdk}
                        type={isPasswordVisible ? "text" : "password"}
                        onChange={e => setCdk(e.target.value)}
                        className="w-full"
                        // 字号小于 16px 时 iOS Safari 聚焦会自动放大页面，弹窗随之缩小
                        classNames={{ input: "text-base", inputWrapper: styles.inputWrapper }}
                        endContent={
                          <button
                            type="button"
                            aria-label={isPasswordVisible ? common("hideCdk") : common("showCdk")}
                            onClick={() => setIsPasswordVisible(!isPasswordVisible)}
                            className="-mr-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-(--a-muted) hover:text-(--a-ink)"
                          >
                            {isPasswordVisible ? (
                              <EyeSlashIcon className="size-5" />
                            ) : (
                              <EyeIcon className="size-5" />
                            )}
                          </button>
                        }
                      />
                    </div>
                    <Link
                      href="/"
                      target="_blank"
                      size="sm"
                      underline="hover"
                      className="min-h-11 self-end text-(--a-accent) sm:self-center"
                    >
                      {t("buyCDKey")}
                    </Link>
                  </div>

                  {shareUrl && (
                    <Input
                      label={t("shareLink")}
                      description={t("copyShareLinkManually")}
                      classNames={{ inputWrapper: styles.inputWrapper }}
                      value={shareUrl}
                      isReadOnly
                      autoFocus
                      onFocus={e => {
                        e.target.select();
                        e.target.scrollIntoView({ block: "center" });
                      }}
                      endContent={
                        <Button
                          className="min-h-11"
                          variant="flat"
                          onPress={async () => {
                            if (await copyText(shareUrl)) {
                              addToast({ description: t("shared"), color: "primary" });
                            }
                          }}
                        >
                          {t("copy")}
                        </Button>
                      }
                    />
                  )}
                </div>
              )}
              {!downloadStarted && (
                <div className="mt-2 text-sm leading-relaxed text-(--a-muted)">
                  {t.rich("disclaimer", {
                    rid: name,
                    br: () => <br />,
                  })}
                  <a
                    href="/disclaimer.html"
                    className="text-(--a-accent) underline underline-offset-2"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t("disclaimerLink")}
                    <span aria-hidden="true">&nbsp;</span>
                  </a>
                </div>
              )}
            </ModalBody>
            <ModalFooter className="gap-2 max-[420px]:grid max-[420px]:grid-cols-2 max-sm:px-4">
              {downloadStarted ? (
                <Button
                  className={`${styles.primary} col-span-full w-full`}
                  onPress={() => {
                    dialogBody.current?.focus();
                    setDownloadStarted(false);
                  }}
                >
                  {common("close")}
                </Button>
              ) : (
                <>
                  <Button
                    className="min-h-11 rounded-full bg-transparent text-base text-(--a-accent) max-[420px]:col-span-full max-[420px]:row-start-2"
                    variant="light"
                    onPress={onModalClose}
                  >
                    {common("cancel")}
                  </Button>
                  <Button
                    className={styles.secondary}
                    onPress={handleShare}
                    isLoading={loading.loading && loading.type === "Share"}
                  >
                    {t("shareLink")}
                  </Button>
                  <Button
                    className={styles.primary}
                    onPress={handleDownload}
                    isLoading={loading.loading && loading.type === "Download"}
                  >
                    {t("download")}
                  </Button>
                </>
              )}
            </ModalFooter>
          </>
        </ModalContent>
      </Modal>
    </div>
  );
}
