type Rates = {
  base?: string;
  rates?: Record<string, number>;
};

// 外部汇率接口无响应时不能让页面一直挂起
const REQUEST_TIMEOUT = 5000;
// 所有接口都不可用且没有缓存时使用的近似汇率，避免价格显示为 NaN
const FALLBACK_RATE = 0.149;
// 超出这个区间说明接口的计价基准或数据有误
const MIN_RATE = 0.1;
const MAX_RATE = 0.2;
// 当前接口超过这个时间还没有结果时，不等它失败就请求下一个
const HEDGE_DELAY = 1000;

// 按优先级排列
const RATE_SOURCES = [
  "https://api.exchangerate-api.com/v4/latest/CNY",
  // 欧洲央行参考汇率，不要求注明来源
  "https://api.frankfurter.dev/v1/latest?base=CNY&symbols=USD",
];

async function fetchUSDRate(url: string, signal: AbortSignal): Promise<number> {
  const res: Response = await fetch(url, {
    // 由 Next.js 数据缓存保存 24 小时
    next: { revalidate: 86400 },
    signal,
  });
  if (!res.ok) {
    throw new Error(`status ${res.status}`);
  }
  const response: Rates = await res.json();
  if (response.base !== "CNY") {
    throw new Error(`unexpected base ${response.base}`);
  }
  const rate = response.rates?.USD;
  // 写成取反的形式，NaN 也会被判为无效
  if (typeof rate !== "number" || !(rate >= MIN_RATE && rate <= MAX_RATE)) {
    throw new Error(`invalid rate ${rate}`);
  }
  return rate;
}

export function getUSDRate(): Promise<number> {
  // 所有请求共用一个超时，避免逐个超时叠加
  const signal = AbortSignal.timeout(REQUEST_TIMEOUT);
  return new Promise(resolve => {
    let started = 0;
    let failed = 0;
    let done = false;
    const startNext = () => {
      if (done || started >= RATE_SOURCES.length) {
        return;
      }
      const url = RATE_SOURCES[started++];
      const hedge = setTimeout(startNext, HEDGE_DELAY);
      fetchUSDRate(url, signal).then(
        rate => {
          clearTimeout(hedge);
          done = true;
          resolve(rate);
        },
        (error: unknown) => {
          clearTimeout(hedge);
          console.error(`Get USD Rate error (${url}):`, error);
          failed++;
          if (failed === RATE_SOURCES.length) {
            resolve(FALLBACK_RATE);
          } else {
            startNext();
          }
        }
      );
    };
    startNext();
  });
}
