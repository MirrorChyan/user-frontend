"use client";

import styles from "@/components/layout/flow.module.css";

import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import {
  Button,
  Input,
  Link,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  useDisclosure,
} from "@heroui/react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { addToast } from "@/components/AppToast";
import { CLIENT_BACKEND } from "@/app/requests/misc";
import { ArrowTopRightOnSquareIcon, EyeIcon, EyeSlashIcon } from "@heroicons/react/16/solid";
import { detectPlatform, isInAppBrowser } from "@/lib/utils/browserDetection";
import {
  findSupportOption,
  matchSupportSelection,
  normalizeOs,
  parseSupportOptions,
  resolveDownloadPlatform,
  type SupportOption,
} from "@/lib/utils/support";
import { copyText } from "@/lib/utils/clipboard";
import { cn } from "@/lib/utils/css";
import { DownloadStatus } from "@/components/DownloadModalWrapper";
import { track } from "@/lib/analytics";
import { getLocalTimeZone } from "@/lib/utils/date";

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

export interface ProjectSelectProps {
  field: "channel" | "system" | "arch" | "filter";
  label: string;
  placeholder?: string;
  options: string[];
  formatLabel?: (value: string) => string;
  value: string;
  onChange: (value: string) => void;
}

/** 布局组件提供卡片和弹窗外观，下载参数和交互由 ProjectCard 统一管理。 */
export interface ProjectCardComponents {
  appearance: ComponentType<{
    project: ProjectCardProps;
    avatarText: string;
    onOpen: () => void;
  }>;
  downloadSelect: ComponentType<ProjectSelectProps>;
  downloadClassNames: { intro: string; cdk: string; disclaimer: string };
}

// 唯一选项自动锁定。旧链接里的失效值和未选中一样，不能绕过下拉框校验。
function selectedValue(options: string[], value: string) {
  if (options.length === 1) return options[0];
  if (options.includes(value)) return value;
  return !value && options.includes("any") ? "any" : "";
}

function showPlatformSelect(options: string[]) {
  return options.length > 1 || (options.length === 1 && options[0] !== "any");
}

type LatestDownloadResult =
  | { status: "ok"; url: string; version: string }
  | { status: "error"; code: number; msg: string }
  | { status: "noUrl"; msg: string };

const CDK_ERROR_CODES = new Set([7001, 7002, 7004, 7005, 8009]);
const OPTION_ERROR_CODES = new Set([1001, 8001, 8002, 8003, 8004]);

// 下载失败原因的大类，用于统计
function downloadErrorKind(code: number): string {
  if (CDK_ERROR_CODES.has(code)) return "cdk";
  if (code === 7003) return "limit";
  if (OPTION_ERROR_CODES.has(code)) return "opt";
  return "other";
}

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

/** res 记录的稳定版最新版本，取各平台中最新的一个 */
interface StableVersion {
  version_name: string;
  updated_at: string;
}

async function fetchStableVersion(
  resource: string,
  signal: AbortSignal
): Promise<StableVersion | null> {
  const query = new URLSearchParams({ rids: resource });
  const response = await fetch(`${CLIENT_BACKEND}/api/resources/summary?${query}`, { signal });
  if (!response.ok) return null;
  const { code, data } = await response.json();
  return code === 0 ? (data?.[resource]?.stable ?? null) : null;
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
  downloadSelect: DownloadSelect,
  downloadClassNames,
  ...props
}: ProjectCardProps & ProjectCardComponents) {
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
  const format = useFormatter();

  // 稳定版的最新版本只在弹窗里显示，打开时再查，不影响页面渲染；undefined 表示还没查过。
  // 查不到或请求失败都不显示，也不再重试
  const [stableVersion, setStableVersion] = useState<StableVersion | null>();
  useEffect(() => {
    if (!isOpen || stableVersion !== undefined) return;
    const controller = new AbortController();
    fetchStableVersion(resource, controller.signal)
      .then(setStableVersion)
      .catch(() => {
        if (!controller.signal.aborted) setStableVersion(null);
      });
    return () => controller.abort();
  }, [isOpen, resource, stableVersion]);

  const availableChannel = useMemo(() => {
    return [...new Set(supportOptions.map(item => item.channel))];
  }, [supportOptions]);

  const selectedChannel = selectedValue(availableChannel, channel);
  const channelOptions = supportOptions.filter(item => item.channel === selectedChannel);
  const availableOS = [...new Set(channelOptions.map(item => item.os))];
  const matchedOs = availableOS.includes(os)
    ? os
    : availableOS.find(value => normalizeOs(value) === normalizeOs(os));
  const selectedOs = selectedValue(availableOS, matchedOs ?? os);
  const availableArch = [
    ...new Set(channelOptions.filter(item => item.os === selectedOs).map(item => item.arch)),
  ];
  const selectedArch = selectedValue(availableArch, arch);

  const updateUrlParams = (channel: string, os: string, arch: string) => {
    const params = new URLSearchParams(window.location.search);
    params.set("rid", resource);
    for (const [key, value] of Object.entries({ channel, os, arch })) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    window.history.replaceState(null, "", `${window.location.pathname}?${params}`);
  };

  // 互斥的状态
  const [loading, setLoading] = useState<{
    loading: boolean;
    type?: "Share" | "Download";
  }>({
    loading: false,
  });

  // 关闭弹窗或修改选项后作废在途请求
  const queryId = useRef(0);
  const cancelPendingQuery = () => {
    if (!loading.loading) return;
    queryId.current += 1;
    setLoading({ loading: false });
  };
  const loadingTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(loadingTimer.current), []);

  const handleChannelChange = (value: string) => {
    cancelPendingQuery();
    setChannel(value);
    setOs("");
    setArch("");
    updateUrlParams(value, "", "");
  };

  const handleOSChange = (value: string) => {
    cancelPendingQuery();
    setOs(value);
    setArch("");
    updateUrlParams(selectedChannel, value, "");
  };

  const handleArchChange = (value: string) => {
    cancelPendingQuery();
    setArch(value);
    updateUrlParams(selectedChannel, selectedOs, value);
  };

  // 下载结果统计，只报错误码，不报 CDK
  const reportDownload = (
    type: "Share" | "Download",
    event: "dl_ok" | "dl_err",
    data: Record<string, string | boolean> = {}
  ) => {
    track(event, {
      rid: resource,
      act: type === "Download" ? "dl" : "share",
      ch: selectedChannel,
      os: selectedOs,
      arch: selectedArch,
      ...data,
    });
  };

  const queryUrl = async (type: "Share" | "Download") => {
    const missing = !selectedChannel
      ? "noChannel"
      : !selectedOs
        ? "noOs"
        : !selectedArch
          ? "noArch"
          : !cdk.trim()
            ? "noCDKey"
            : undefined;
    if (missing) {
      addToast({
        title: t(missing),
        type: "warning",
      });
      reportDownload(type, "dl_err", { why: missing === "noCDKey" ? "no_cdk" : "opt" });
      return;
    }
    // 根据当前选择的 channel、os、arch 找到对应的 supportOption，获取其 rid 和下载用的系统、架构
    const currentOption = findSupportOption(
      supportOptions,
      selectedChannel,
      selectedOs,
      selectedArch
    );
    if (!currentOption) {
      reportDownload(type, "dl_err", { why: "opt" });
      return;
    }
    const targetResource = currentOption.rid || resource;
    const target = resolveDownloadPlatform(currentOption);

    const query = new URLSearchParams({
      os: target.os,
      arch: target.arch,
      channel: selectedChannel,
      cdk: cdk.trim(),
      user_agent: "mirrorchyan_web",
    });

    const id = ++queryId.current;
    setLoading({ loading: true, type });
    const result = await fetchLatestDownload(targetResource, query).catch((error: unknown) => {
      console.error(error);
      return null;
    });
    if (id !== queryId.current) return;
    setLoading({ loading: false, type });

    if (!result) {
      addToast({ title: common("networkError"), type: "danger" });
      reportDownload(type, "dl_err", { why: "net" });
      return;
    }
    if (result.status === "error") {
      const code = String(result.code);
      // 只有 code 为 1 时使用服务端文案，未知错误码使用通用提示。
      const messageKey = t.has(code) ? code : "downloadFailed";
      addToast({
        title: result.code === 1 && result.msg ? result.msg : t(messageKey),
        type: "warning",
      });
      reportDownload(type, "dl_err", { why: downloadErrorKind(result.code), code });
      return;
    }
    if (result.status === "noUrl") {
      addToast({ title: result.msg || t("downloadFailed"), type: "danger" });
      reportDownload(type, "dl_err", { why: "other", code: "no_url" });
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
    reportDownload("Share", "dl_ok");
    const downloadKey = url.substring(url.lastIndexOf("/") + 1);
    const link = `${window.location.origin}/${locale}/projects/?${new URLSearchParams({
      source: `dlshare-${resource}`,
      download: downloadKey,
    })}`;

    // 接口返回后已失去用户激活，Safari/iOS 可能拒绝写入剪贴板，此时展示链接让用户手动复制
    if (await copyText(link)) {
      setShareUrl("");
      addToast({
        title: t("shared"),
        type: "success",
      });
    } else {
      setShareUrl(link);
    }
  };

  const handleDownload = async () => {
    const url = await queryUrl("Download");
    if (!url) {
      return;
    }

    // App 内置浏览器会拦截下载；其他浏览器在 await 之后打开新窗口也可能被拦截
    const inApp = isInAppBrowser();
    const opened = !inApp && window.open(url, "_blank") !== null;
    reportDownload("Download", "dl_ok", { open: opened });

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
    clearTimeout(loadingTimer.current);
    loadingTimer.current = setTimeout(() => {
      setIsLoadingAnimation(false);
    }, 1000);
  };

  const openModal = () => {
    if (!download) {
      addToast({
        title: p("onlyInternalUpdate", { name }),
      });
      return;
    }
    onOpen();
    updateUrlParams(selectedChannel, selectedOs, selectedArch);
  };

  const onModalClose = () => {
    onClose();
    queryId.current += 1;
    setLoading({ loading: false });
    clearTimeout(loadingTimer.current);
    const s = new URLSearchParams(window.location.search);
    for (const key of ["rid", "channel", "os", "arch"]) s.delete(key);
    // URLSearchParams.size 在 Chrome 113 / Safari 17 以下不存在
    if (s.toString() === "") {
      window.history.replaceState(null, "", window.location.pathname);
    } else {
      window.history.replaceState(null, "", `${window.location.pathname}?${s}`);
    }

    setDownloadStarted(false);
    setIsPasswordVisible(false);
    setIsLoadingAnimation(false);
    setShareUrl("");
  };

  return (
    <>
      <Card project={props} avatarText={avatarText} onOpen={openModal} />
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
                  <div className={cn("flex items-start gap-3", downloadClassNames.intro)}>
                    {image ? (
                      <img
                        src={image}
                        alt=""
                        width={64}
                        height={64}
                        className="size-16 shrink-0 rounded-2xl bg-(--mc-soft) object-cover"
                      />
                    ) : (
                      <span
                        className="grid size-16 shrink-0 place-items-center rounded-2xl bg-(--mc-tint) text-2xl font-semibold text-(--mc-accent)"
                        aria-hidden="true"
                      >
                        {avatarText}
                      </span>
                    )}
                    <div className="min-w-0 self-center text-sm leading-relaxed wrap-anywhere">
                      <p>{desc}</p>
                      {stableVersion && (
                        <p className="mt-1 text-(--mc-muted)">
                          {p("latestStable", {
                            version: stableVersion.version_name,
                            // 只在客户端请求到之后渲染，可以按浏览器时区显示
                            date: format.dateTime(new Date(stableVersion.updated_at), {
                              dateStyle: "medium",
                              timeZone: getLocalTimeZone(),
                            }),
                          })}
                        </p>
                      )}
                      {url && (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={e => e.stopPropagation()}
                          className="inline-flex min-h-11 items-center gap-1 text-balance text-(--mc-accent) hover:underline"
                        >
                          <ArrowTopRightOnSquareIcon className="size-4 shrink-0" />
                          {p("openProjectHomepage")}
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <DownloadSelect
                      field="channel"
                      label={t("channel")}
                      placeholder={t("noChannel")}
                      value={selectedChannel}
                      options={availableChannel}
                      formatLabel={value => t(value)}
                      onChange={handleChannelChange}
                    />
                    {showPlatformSelect(availableOS) && (
                      <DownloadSelect
                        field="system"
                        label={t("system")}
                        placeholder={t("noOs")}
                        value={selectedOs}
                        options={availableOS}
                        onChange={handleOSChange}
                      />
                    )}
                    {showPlatformSelect(availableArch) && (
                      <DownloadSelect
                        field="arch"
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
                        onChange={e => {
                          cancelPendingQuery();
                          setCdk(e.target.value);
                        }}
                        className="w-full"
                        // 字号小于 16px 时 iOS Safari 聚焦会自动放大页面，弹窗随之缩小
                        classNames={{
                          input: "text-base",
                          inputWrapper: downloadClassNames.cdk,
                        }}
                        endContent={
                          <button
                            type="button"
                            aria-label={isPasswordVisible ? common("hideCdk") : common("showCdk")}
                            onClick={() => setIsPasswordVisible(!isPasswordVisible)}
                            className="-mr-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-(--mc-muted) hover:text-(--mc-ink)"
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
                      href={`/${locale}/get-start`}
                      target="_blank"
                      rel="noopener"
                      size="sm"
                      underline="hover"
                      className="min-h-11 self-end text-(--mc-accent) sm:self-center"
                      onPress={() => track("dl_buy", { rid: resource, has_cdk: cdk.trim() !== "" })}
                    >
                      {t("buyCDKey")}
                    </Link>
                  </div>

                  {shareUrl && (
                    <Input
                      label={t("shareLink")}
                      description={t("copyShareLinkManually")}
                      classNames={{
                        inputWrapper: downloadClassNames.cdk,
                        input: "text-base",
                        description: "text-sm text-(--mc-muted)",
                      }}
                      value={shareUrl}
                      isReadOnly
                      autoFocus
                      onFocus={e => {
                        e.target.select();
                        e.target.scrollIntoView({ block: "center" });
                      }}
                      endContent={
                        <Button
                          className="min-h-11 rounded-full bg-transparent text-sm font-medium text-(--mc-accent)"
                          variant="light"
                          onPress={async () => {
                            if (await copyText(shareUrl)) {
                              addToast({ title: t("shared"), type: "success" });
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
                <div
                  className={cn(
                    "mt-2 text-sm leading-relaxed text-(--mc-muted)",
                    downloadClassNames.disclaimer
                  )}
                >
                  {t.rich("disclaimer", {
                    rid: name,
                    br: () => <br />,
                  })}
                  <a
                    href="/disclaimer.html"
                    className="text-(--mc-accent) underline underline-offset-2"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t("disclaimerLink")}
                    <span aria-hidden="true">&nbsp;</span>
                  </a>
                </div>
              )}
            </ModalBody>
            <ModalFooter
              className={cn("gap-2 max-sm:px-4", !downloadStarted && styles.downloadFooter)}
            >
              {downloadStarted ? (
                <Button
                  className={`${styles.primary} w-full`}
                  onPress={() => {
                    dialogBody.current?.focus();
                    clearTimeout(loadingTimer.current);
                    setIsLoadingAnimation(false);
                    setDownloadStarted(false);
                  }}
                >
                  {t("backToOptions")}
                </Button>
              ) : (
                <>
                  <Button
                    className="min-h-11 rounded-full bg-transparent text-base text-(--mc-accent)"
                    variant="light"
                    onPress={onModalClose}
                  >
                    {common("cancel")}
                  </Button>
                  <Button
                    className={styles.secondary}
                    onPress={handleShare}
                    isDisabled={loading.loading}
                    isLoading={loading.loading && loading.type === "Share"}
                  >
                    {t("shareLink")}
                  </Button>
                  <Button
                    className={styles.primary}
                    onPress={handleDownload}
                    isDisabled={loading.loading}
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
    </>
  );
}
