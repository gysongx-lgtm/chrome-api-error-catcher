/*
 * @Author: jinfei jinfei@tianmagroup.com
 * @Date: 2026-01-25 09:20:28
 * @LastEditors: jinfei jinfei@tianmagroup.com
 * @LastEditTime: 2026-02-08 09:25:22
 * @FilePath: \chrome-api-error-catcher\background.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */

async function sendToDingTalk(errorData, webhookUrl) {
  const message = {
    msgtype: "markdown",
    markdown: {
      title: "接口报错",
      text:
        `### 接口异常: ${errorData.pageTitle} ##\n\n` +
        `**报错时间**: ${new Date(errorData.timestamp).toLocaleString("zh-CN")}\n\n` +
        `**接口地址**: **${errorData.url}**\n\n` +
        `**请求参数**: \n\`\`\`json\n${JSON.stringify(errorData.data, null, 2) || "--"}\n\`\`\`\n\n` +
        `**请求方法**: ${errorData.method}\n\n` +
        `**状态码**: **${errorData.status}**\n\n` +
        // `**错误信息**: **${errorData.errorMessage || "--"}**\n\n` +
        `**页面地址**: ${errorData.pageUrl || ""}\n\n` +
        `---\n`
    }
  };
  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(message),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
}

function getQuery(url) {
  const params = {};
  try {
    new URL(url).searchParams.forEach((v, k) => params[k] = v);
  } catch {}
  return params;
}

function getBody(body) {
  if (body.raw) {
    try {
      return new TextDecoder().decode(body.raw[0].bytes);
    } catch {}
  }
  return null;
}

const cache = {};
chrome.webRequest.onBeforeRequest.addListener(
  (d) => {
    const isApiRequest = d.type === 'xmlhttprequest'
    if (!isApiRequest) {
      return;
    }
    cache[d.requestId] = {
      url: d.url,
      method: d.method,
      query: getQuery(d.url),
      body: d.requestBody ? getBody(d.requestBody) : null
    };
    console.log('cache', cache);
  },
  { urls: ["*://localhost/*"] },
  ["requestBody"]
);

chrome.webRequest.onCompleted.addListener(
  function(details) {
    const isApiRequest = details.type === 'xmlhttprequest'
    if (!isApiRequest || details.statusCode < 400) return;
    chrome.storage.sync.get(
      [
        "errorMonitoringEnabled",
        "webhookUrl",
      ],
      function (settings) {
        if (!settings.errorMonitoringEnabled) return;
        if (!settings.webhookUrl) return;
        if (details.tabId >= 0) {
          const req = cache[details.requestId];
          chrome.tabs.get(details.tabId, function(tab) {
            const errorData = {
              url: details.url,
              data: req.body || req.query,
              status: details.statusCode,
              statusText: details.statusLine,
              method: details.method,
              pageUrl: (tab && tab.url) || "",
              errorMessage: "",
              timestamp: new Date().toISOString(),
              pageTitle: (tab && tab.title) || "",
            };
            sendToDingTalk(errorData, settings.webhookUrl);
            delete cache[details.requestId];
          });
        }
      }
    );
  },
  { urls: ["*://localhost/*"] },
  ['responseHeaders']
);
