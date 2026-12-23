// 模組沒有啟動時（瀏覽器太舊、被安全政策擋下、檔案缺漏）給出說明，而不是停在讀取畫面
setTimeout(function () { var e = document.getElementById('loadt'); if (!window.__started && e) e.textContent = '程式沒有啟動。請重新整理，或換用新版 Chrome、Edge、Safari。'; }, 15000);
