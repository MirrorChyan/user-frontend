import type { ProjectCardProps } from "@/components/ProjectCard";
import { SERVER_BACKEND } from "@/app/requests/misc";

// 后端无响应时不能让页面一直挂起
const REQUEST_TIMEOUT = 10_000;

/** 获取项目列表，用 null 区分请求失败和正常空列表 */
export async function getProjects(backend = SERVER_BACKEND): Promise<ProjectCardProps[] | null> {
  try {
    const res = await fetch(`${backend}/api/misc/project`, {
      // 首页和项目页共用，缓存 60 秒
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    });
    if (!res.ok) {
      console.error("Get Projects resp error:", res.status);
      return null;
    }
    const { ec, data } = await res.json();
    return ec === 200 && Array.isArray(data) ? data : null;
  } catch (error) {
    console.error("Get Projects error:", error);
    return null;
  }
}
