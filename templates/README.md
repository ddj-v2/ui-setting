# DDJ v1 局部樣板維護

`ddjv1/` 的修改基準為 **@hydrooj/ui-default@4.59.2**，本機搭配 HydroOJ 5.1.5 驗證。這是比對用的版本，沒有鎖定執行環境。其他既有樣板不在這份紀錄的範圍內。

上游檔案皆相對於 `node_modules/@hydrooj/ui-default/templates/`。

| 局部樣板 | 上游比對檔案 | 升級時檢查 |
| --- | --- | --- |
| ddjv1/home.html | main.html、partials/homepage/contest.html | content 區塊、首頁模組、競賽、partials/homepage/ranking.html 及 author-scoreboard 的題目可見性 |
| ddjv1/recent.html | partials/homepage/recent_problems.html | recent_problems 資料、題號與標籤查詢 |
| ddjv1/problems.html | problem_main.html、partials/problem_list.html | 表頭、批次選取、收藏及 PJAX 的 problem_list |
| ddjv1/paginator.html | components/paginator.html | page、num_pages、add_qs、position 參數及換頁連結 |
| ddjv1/contests.html | contest_main.html | contest__list、篩選與分頁 |
| ddjv1/banks.html | user_detail.html | profile-content 及原生分頁 |
| ddjv1/forum.html | discussion_main_or_node.html、partials/discussion_list.html | 討論節點、置頂、隱藏和分頁 |

升級時先比對上述檔案和 `backendlib/template.ts` 的樣板註冊方式，再檢查套件根目錄 `zj-templates.ts` 的插入位置。重啟 HydroOJ，確認日誌沒有出現 `Native layout retained` 或 `Native template fallback`。以 ddjv1 淺色模式測試首頁、題庫整頁與 PJAX、競賽、用戶、討論區，再以深色模式和其他域核對原生外觀。驗證後更新本表及相關樣板檔頭。

## 共用文字分頁

`zj-templates.ts` 以 `paged` 清單限定需要替換分頁的公開樣板。只有 ddjv1 淺色版的樣板副本會把 `paginator.render` 導向 `ddjv1/paginator.html`，保留上游傳入的頁數、排序與篩選參數。題庫和討論區列表的局部樣板直接匯入同一份巨集。其他域、深色模式與後台保持原樣。

升級後核對 ranking、author_ranking（author-scoreboard 套件）、contest_main、training_main、homework_main、problem_statistics、problem_solution、discussion_detail 的巨集呼叫。作者榜使用獨立頁面，須同時測試連結攔截與樣式。record_main 沒有總頁數，以 frontend/zj-layout.js 的 recordPager 沿用原生下一頁權限，並保留網址查詢條件。首頁的 more... 屬於列表入口，並非分頁。
