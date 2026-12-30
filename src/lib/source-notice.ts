// Access observations from the December 30 source review, not permanent link classifications.
export const limitedSources = new Set([
  "https://ir.baidu.com/news-releases/news-release-details/baidu-announces-second-quarter-2023-results/",
  "https://static.cninfo.com.cn/finalpage/2024-04-23/1219744478.PDF",
  "https://static.cninfo.com.cn/finalpage/2025-04-22/1223191180.PDF",
  "https://static.cninfo.com.cn/finalpage/2025-08-22/1224535261.PDF",
  "https://static.cninfo.com.cn/finalpage/2026-04-29/1225268686.PDF",
  "https://www.sberbank.com/ru/news-and-media/press-releases/article?blockID=7&lang=ru&newsID=51d951d9-3961-489a-9edb-c7d7b284a659&regionID=77&type=NEWS",
  "https://www.sberbank.ru/ru/sberpress/all/article?blockID=1303&lang=ru&newsID=8d5ab003-3d9d-4342-abdb-693a6d99a47d&regionID=77&type=NEWS"
]);

// A page number identifies the passage, not a claim about the whole document.
const passages: Record<string, [string, string]> = {
  "https://www1.hkexnews.hk/listedco/listconews/sehk/2023/0822/2023082200508.pdf#page=3": [
    "港交所披露的百度季报第 3 页确认 2023 年 5 月推出文心 3.5，未给出具体日期。",
    "Baidu’s quarterly results on HKEX, p. 3, date the ERNIE 3.5 launch to May 2023 without specifying the day.",
  ],
  "https://disc.static.szse.cn/disc/disk03/finalpage/2024-04-22/c59db4a5-0fb9-4852-b238-1870c5d6906d.PDF#page=14": [
    "深交所披露的讯飞 2023 年报第 14 页列出 V1.0 至 V3.0 的发布日期，未说明各渠道开放时间。",
    "iFLYTEK’s 2023 annual report on SZSE, p. 14, lists launch dates for V1.0 through V3.0. Availability by channel is unspecified.",
  ],
  "https://disc.static.szse.cn/disc/disk03/finalpage/2025-04-21/dc258dad-4869-48e6-898a-0ec84a9851d3.PDF#page=11": [
    "深交所披露的讯飞 2024 年报第 11 页确认 1 月 30 日发布 V3.5，6 月 27 日发布 V4.0。",
    "iFLYTEK’s 2024 annual report on SZSE, p. 11, dates V3.5 to January 30 and V4.0 to June 27.",
  ],
  "https://disc.static.szse.cn/disc/disk03/finalpage/2025-08-22/dd933d62-f864-4d47-ac1d-8c1d9fccfd43.PDF#page=43": [
    "深交所披露的讯飞 2025 年半年报第 43 页确认 1 月 15 日发布 X1。",
    "iFLYTEK’s 2025 interim report on SZSE, p. 43, dates the X1 launch to January 15.",
  ],
  "https://disc.static.szse.cn/download/disc/disk03/finalpage/2026-07-15/19f75dad-75b8-4c41-b297-13da10b66f8e.PDF#page=2": [
    "深交所披露的讯飞 2026 年半年度业绩预告第 2 页列出 X2 Flash 的 4 月 29 日发布日和 30B 总参数量。3B 激活量另见演示稿转载。",
    "iFLYTEK’s 2026 half-year earnings forecast on SZSE, p. 2, lists the April 29 launch date and 30B total parameters. The 3B active count comes from a separate copy of the presentation.",
  ],
  "https://disc.static.szse.cn/disc/disk03/finalpage/2026-08-21/96392fda-b44a-43a9-9587-02f277a34e67.PDF#page=10": [
    "讯飞 2026 年半年报第 10 页记载 X2 Flash 发布时同步开放 API，也介绍了 X2 VL 的视觉推理能力。第 25 页列出 X2 Flash 的 4 月 29 日发布日与 30B 参数量。",
    "iFLYTEK’s 2026 interim report, p. 10, confirms API access at the X2 Flash launch and describes visual reasoning in X2 VL. Page 25 lists April 29 and 30B parameters for X2 Flash.",
  ],
  "https://sberbusiness.live/news/sber-otkryl-dostup-k-gigachat-dlia-vsekh-zhelaiushchikh": [
    "SberBusiness 确认 2023 年 9 月 5 日开放公众访问，未说明所有开发者 API 的开放时间。",
    "SberBusiness confirms public access on September 5, 2023. Availability dates for individual developer APIs are unspecified.",
  ],
  "https://sberdevices.ru/press/detail/gigachat_vs_chatgpt_sber_otkryvaet_dostup_k_svoei_noveisei_neirosetevoi_modeli/": [
    "SberDevices 在 2023 年 4 月 24 日发布 GigaChat 时说明，首阶段为邀请测试。",
    "SberDevices announced GigaChat on April 24, 2023 and described the initial test as invitation-only.",
  ],
};

export function sourceNotice(url: string, en: boolean): string {
  if (limitedSources.has(url)) return en
    ? "Direct access was limited on 2026-12-30. See the alternative sources above."
    : "2026-12-30 复核时直连受限，可查阅上方补充出处。";
  return passages[url]?.[en ? 1 : 0] ?? "";
}
