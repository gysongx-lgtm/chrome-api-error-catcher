/*
 * @Author: jinfei jinfei@tianmagroup.com
 * @Date: 2026-01-25 09:20:21
 * @LastEditors: jinfei jinfei@tianmagroup.com
 * @LastEditTime: 2026-02-06 16:46:23
 * @FilePath: \chrome-api-error-catcher\popup.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
document.addEventListener("DOMContentLoaded", function () {
  const errorMonitoring = document.getElementById("errorMonitoring");
  const statusText = document.getElementById("statusText");
  const webhookUrl = document.getElementById("webhookUrl");
  const saveSettings = document.getElementById("saveSettings");

  // 加载保存的设置
  chrome.storage.sync.get(
    ["errorMonitoringEnabled", "webhookUrl"],
    function (data) {
      errorMonitoring.checked = data.errorMonitoringEnabled || false;
      statusText.textContent = errorMonitoring.checked
        ? "监控已开启"
        : "监控已关闭";
      webhookUrl.value = data.webhookUrl || "";
    },
  );

  // 开关状态改变
  errorMonitoring.addEventListener("change", function () {
    statusText.textContent = errorMonitoring.checked
      ? "监控已开启"
      : "监控已关闭";
    // chrome.storage.sync.set(
    //   {
    //     errorMonitoringEnabled: errorMonitoring.checked,
    //   },
    //   function () {
    //     statusText.textContent = errorMonitoring.checked
    //       ? "监控已开启"
    //       : "监控已关闭";

    //     // 通知content script更新状态
    //     chrome.tabs.query(
    //       { active: true, currentWindow: true },
    //       function (tabs) {
    //         if (tabs[0]) {
    //           chrome.tabs.sendMessage(tabs[0].id, {
    //             action: "updateMonitoringStatus",
    //             enabled: errorMonitoring.checked,
    //           });
    //         }
    //       },
    //     );
    //   },
    // );
  });

  // 保存设置
  saveSettings.addEventListener("click", function () {
    const settings = {
      errorMonitoringEnabled: errorMonitoring.checked,
      webhookUrl: webhookUrl.value.trim(),
    };
    chrome.storage.sync.set(settings);
    // 通知content script更新状态
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          action: "updateMonitoringStatus",
          enabled: errorMonitoring.checked,
        });
      }
    });
  });
});
