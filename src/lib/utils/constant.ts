import { CLIENT_BACKEND } from "@/app/requests/misc";

export const QQ_GROUP = "https://qm.qq.com/q/M9GXqXzDeG";

export const getGroupUrl = async () => {
  try {
    const resp = await fetch(`${CLIENT_BACKEND}/api/misc/contact_us`);
    if (resp.ok) {
      const { QQGroupLink } = (await resp.json()).data;
      return QQGroupLink;
    }
  } catch (e) {
    console.log(e);
  }
  return QQ_GROUP;
};
