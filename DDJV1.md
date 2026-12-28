# ddjv1 用戶頁

在 ddj-v2/ui-setting 的 cd49056 版本套用完整 Patch，或使用整合版原始碼取代該版本。增量 Patch 適用於上一版含 DDJ 橫幅的套件。沿用原專案安裝並重啟 HydroOJ，不要同時啟用舊版獨立主題。請一併部署 index.ts、zj-profile.ts、zj-templates.ts、templates/ddjv1、public 和 frontend。

進入 ddjv1 → 域管理 → 編輯域 → ZeroJudge 題庫分類。首次編輯自動帶入舊版五欄。按「＋ 新增分類」增加一列，可改名、編輯前綴、上移或刪除，最後儲存域設定。勾選「收納未匹配題目」指定預設類別。以下前綴只供示範。

| 題庫 | 範例 |
|---|---|
| 基礎題庫 | a,b,c |
| 競賽題庫 | C,Contest |
| IOI/APCS | IOI,APCS |
| UVa 題庫 | UVa,UVA |
| 原創/不分類題庫 | local |

使用題目的原始 PID（無 PID 用數字 docId），以空白或逗號分隔，區分大小寫。最長前綴優先，同長按上表順序。每題只算一次，未匹配歸預設類別。若未勾選預設類別，有剩餘題目才自動顯示「未分類」。刪除類別不會刪題，列表可以留空。儲存後重新整理個人頁。

以查看者可見題目為分母。通過題目取 Hydro 個人頁已通過清單及一般提交 AC 的聯集。其他有一般評測結果的題目為嘗試未通過，其餘按未嘗試顯示。空分類顯示 —。各狀態次數僅計一般提交的 AC、WA、TLE、MLE、OLE、RE、CE、FE、HK、SE，不計競賽、自測、生成、等待、取消或忽略。僅有競賽失敗紀錄者會顯示未嘗試。查看他人需要查看題目與評測紀錄權限，權限不足或查詢失敗時回退至原先的通過清單。深色模式沿用 Hydro 原版。

## 討論區和競賽區

ddjv1 淺色模式下，討論主頁顯示 ID、使用者、題目或節點、主旨、點閱和發表日期。同一節點內省略題目欄。ID 顯示 Hydro ObjectId 末六碼，完整值在提示中，日期取 ObjectId 建立時間。沿用原有的發文權限、節點選擇及分頁。

競賽區參考 2019-08-03 的 DandanJudge 存檔。依當頁的起訖時間分組，時間採瀏覽器所在時區。未開始與進行中為五欄，已結束為四欄。Hydro 沒有對應的暫停欄位。保留原搜尋、分頁、賽制和參賽資訊。未提供後端資料時仍使用 Hydro 列表。

## 版型更新

部署時請完整複製 frontend 目錄，包含 zj-layout.js、zj-layout.css 及 zj-lists.js。桌機導覽列依原站可用權限顯示主入口與搜尋框，更多功能放在「更多」。手機保留原生選單。題庫、討論區、競賽區及題目頁的側欄由頁首按鈕展開。用戶頁下方可展開原有分頁與個人操作。

排行榜沿用 Hydro RP 名次和 AC 題數，其餘狀態統計當頁使用者對公開題目的普通提交次數，排除比賽及自測。查詢僅篩選當頁。沒有查看紀錄權限或統計逾時時沿用 Hydro 排名。題庫的加入時間由文件建立日期換算，未提供修改日期時不顯示最近更新欄。首頁沿用站台設定的模組，有安裝 author-scoreboard 且有排名權限時補入作者表。

首頁使用原生 9:3 配置時，頂部依序為 OJ 介紹、競賽列表及上下排列的 Top Coder、Top Author，桌機欄寬比例為 2:1:1。作者榜需要 author-scoreboard 及排名權限。手機自動改為單欄。題庫僅在已通過的題目序號後顯示綠勾。提交紀錄的序號旁顯示通過勾號或評測結果縮寫，點選可查看該次提交。

首頁橫幅沿用 public/ddj-v1_banner.svg。題庫僅保留導覽列搜尋，通過統計放在標籤左側，以題目狀態表每位使用者的紀錄計算。比例為通過人數除以有評測狀態的人數，無人嘗試時顯示 0%。點選人數可查看該題的提交紀錄。

## 局部樣板與升級檢查

只有 ddjv1 的淺色介面使用混合版型。zj-templates.ts 透過 ui-default 的 template 服務，在記憶體中複製目前安裝的外層樣板並插入局部樣板。既有的同域專用樣板優先。原始檔案與其他域的樣板不變。修改後請重啟 HydroOJ。

| templates/ddjv1 檔案 | 伺服器輸出範圍 |
| --- | --- |
| home.html | 首頁介紹、第一個競賽模組及右欄兩榜 |
| problems.html | 題庫表格、勾號、統計及分頁，含 PJAX |
| contests.html | 分組競賽表格 |
| banks.html | 用戶題庫、解題比例及評測次數 |
| forum.html | 討論區總表、節點列表和分頁 |

導覽列、作者榜整合、側欄按鈕、用戶統計位置和提交紀錄更新由前端處理。原生編輯功能及外層頁面仍依賴 ui-default。

升級 ui-default 後請檢查 zj-templates.ts 的 slots 是否仍能對應上游 HTML。找不到插入位置或渲染發生例外時會記錄 [ui-setting] 並改用原樣板。請比對其他域及深色模式，另測題庫搜尋、空結果、批次選取、討論節點、用戶頁與競賽篩選。直接測 PJAX 時需帶 Accept: application/json。

首頁 Top Coder 在啟用 ranking 模組時依域內 nAccept 排序，完整排行榜仍依 Hydro RP 排序。Top Author 依 author-scoreboard 的可見題目規則計算出題數，升級作者套件時請一併核對 zj-profile.ts 的 homeBoards。兩榜各最多十人，同數時依 UID 升冪排列，均需查看排名權限。題庫上方依 Hydro 提供的 ppcount 列出所有頁碼，搜尋無結果時隱藏。

首頁「最近更新」使用 templates/ddjv1/recent.html，沿用 Hydro 首頁 recent_problems 模組的公開題目、數量及建立時間倒序。桌面和平板由左欄向下排列再接右欄，600px 以下改為單欄。

首頁競賽區參考 2025-02-16 DDJ 存檔，依 Hydro 首頁 contest 模組提供的可見清單，僅顯示未結束的競賽。參賽按鈕開啟原生競賽頁，報名仍需在該頁完成。首頁省略 discussion_nodes，討論區內的節點功能保留。

登入與註冊使用 frontend/zj-auth.css，只在 ddjv1 淺色模式生效。保留原生表單 DOM、name、id、POST 及驗證流程，讓 hydrooj-turnstile 的 XPath 注入可繼續使用。作者套件預設僅包含註冊，登入需在其 registration 設定另行啟用。請使用與站台原生表單匹配的 XPath。主題不設定或更動 Turnstile key/secret，不控制提交按鈕 visibility。
