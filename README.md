# Tech Alliance Consultancy（Tech Alliance株式会社 / TAC TOKYO）コーポレートサイト

IT・エンジニア領域に特化した人材紹介・人材派遣会社のコーポレートサイト。
**日本語・英語・簡体中文・繁體中文の4言語**、多ページ構成、静的HTML/CSS/JS で構築。
既存サイト（tacjob.com / Odoo）の内容を踏襲し、日本のIT猎头・人材派遣会社らしい
デザインへ刷新しました。ヘッダー右上の **JA / EN / 简体 / 繁體** で言語を切り替えられます。

- 日本語：ルート直下（`index.html` など）
- English：`/en/`
- 简体中文：`/zh/`
- 繁體中文：`/zh-hant/`（简体から opencc で自動生成／後述）

お問い合わせフォームは、同梱の Node バックエンドで **info@tacjob.com（Cc: jane.z@tacjob.com,
terence.w@tacjob.com）**へ自動送信できます（未設定時は自動的に mailto フォールバック）。
全ページに設置したAIチャットで訪問者が連絡先を入力した場合も、同じ宛先に通知メールが届きます
（詳細は後述）。

## 主な掲載事項
- **労働者派遣事業許可番号：派13-318670**（取得済み）を全ページに掲載。
- 有料職業紹介事業許可番号：13-ユ-317654。
- ※プライバシーマーク（旧 0118-01-043493）は実在しないため**全ページから削除済み**。

## ページ構成（各言語 8ページ＋求人15・記事6／4言語で計116ページ）
| ファイル | 内容 |
|---|---|
| `index.html` | トップ（ヒーロー、理念、企業/求職者、サービス概要、選ばれる理由、許認可、CTA）|
| `services.html` | サービス（人材紹介・ヘッドハンティング／エグゼクティブサーチ／人材派遣）|
| `company.html` | 会社概要（代表メッセージ、ビジョン/ミッション、バリュー、会社情報、メンバー紹介）|
| `jobs.html` | 求人情報（専門領域、応募の流れ、選ばれる理由）|
| `contact.html` | お問い合わせ（フォーム＋全拠点情報）|
| `privacy-policy.html` | 個人情報保護方針 |
| `privacy-handling.html` | 個人情報のお取扱いについて |
| `insights.html` | インサイト（記事一覧）|
| `en/*` `zh/*` `zh-hant/*` | 上記8ページの英語版・簡体中文版・繁體中文版（`../css` `../js` `../assets` を共有参照）|
| `css/style.css` | 共通スタイル（デザインシステム・言語切替・レスポンシブ）|
| `js/main.js` | ナビ開閉・スクロール演出・数値カウント・フォーム送信（4言語対応）|
| `js/chatbot.js` | AIチャットウィジェット（4言語・Markdown除去）|
| `server/index.js` | 静的配信＋お問い合わせメール送信API（`/api/contact`）|
| `assets/favicon.svg` | ファビコン／ロゴマーク |

4言語は相互に `hreflang`（ja / en / zh-Hans / zh-Hant / x-default）を設定済み。
ヘッダーの言語切替で相互に行き来できます（例：`index.html` ⇄ `en/index.html` ⇄
`zh/index.html` ⇄ `zh-hant/index.html`）。

## 中国大陸での表示について
中国本土でブロックされる **Google Fonts は使用していません**。フォントは各OSの
システムフォント（中国語：PingFang SC / Microsoft YaHei 等）にフォールバックするため、
中国大陸からも高速・確実に表示されます。外部依存は無く、全ページ自己完結です。

## お問い合わせフォーム＝メール自動送信の設定
フォーム送信は `server/index.js` の `POST /api/contact` が受け、SMTP でメール送信します。
宛先 **info@tacjob.com**、Cc **jane.z@tacjob.com, terence.w@tacjob.com**、送信元
**HRadmin@tacjob.com**（阿里企业邮箱）。

**認証情報はコードに書かず、`.env` で管理します（`.env` は Git 追跡対象外）。**

セットアップ手順：
```bash
cd ~/Desktop/Website
npm install                       # nodemailer を導入
cp .env.example .env              # .env を作成
#  .env を開き SMTP_PASS にメールボックスのパスワードを設定
npm start                         # http://localhost:4173 で サイト＋API 起動
```
`.env` の主な項目（`.env.example` 参照）：
- `SMTP_HOST`（既定 `smtp.qiye.aliyun.com` ＝ 2026-07-27 に疎通確認済み ／ 別候補 `smtp.mxhichina.com`）, `SMTP_PORT`（465/SSL）
- `SMTP_USER`（`HRadmin@tacjob.com`）, **`SMTP_PASS`（要設定）**
- `MAIL_TO`（`info@tacjob.com`）, `MAIL_CC`（`jane.z@tacjob.com,terence.w@tacjob.com` — カンマ区切りで
  複数指定可）— お問い合わせフォームと下記AIチャットのリード通知、両方の宛先として共通で使われます。

セキュリティ上の注意：
- パスワードをフロント（HTML/JS）に書くと全公開で漏洩します。必ずサーバー側 `.env` のみで管理してください。
- チャット等で共有したパスワードは**変更（ローテーション）を推奨**します。可能なら送信専用のアプリ用パスワードを利用してください。
- `SMTP_PASS` 未設定でもサイトは動作し、フォームは自動的に **mailto フォールバック**（宛先 info、Cc jane.z/terence.w）になります。
- 迷惑メール対策のハニーポット（`_gotcha`）と簡易レート制限を実装済み。

## AIチャットサポート（/api/chat）— 話術・リード通知・デュアルAI
**全ページ**（JA/EN/简体/繁體、求人・記事の詳細ページを含む）にチャットウィジェット（`js/chatbot.js`、
マスコット＋吹き出し）を設置し、バックエンド `server/index.js` の `POST /api/chat` が返答します。

**AIプロバイダーの振り分け（`pickProvider()`、`server/index.js`）：**
- 日本語 → **Claude**（Anthropic API）
- 中国語 → **DeepSeek**
- 英語・簡単な内容 → **DeepSeek**、英語・長文/複数質問など複雑な内容 → **Claude**
- 振り分け先のAPIキーが未設定の場合は、もう一方のプロバイダーに自動フォールバック（両方未設定の
  場合のみチャットが無効化）。`.env` に `DS_API_KEY` と `ANTHROPIC_API_KEY` の両方、または
  どちらか一方を設定してください。
- **キーがあっても呼び出しが失敗した場合（残高切れ・キー失効・障害）も、もう一方へ自動フォールバック**
  します。さらに**サーキットブレーカー**を実装済み：同一プロバイダーが3回連続で失敗すると
  10分間そのプロバイダーをスキップし（毎回失敗を待つ無駄な待ち時間をなくす）、10分後に1回だけ
  再試行して復旧すれば自動的に通常運用へ戻ります。**つまり Claude が使えない状態でも、
  日本語チャットは DeepSeek で途切れず動き続けます。**

> **⚠ Claude Pro（$20/月）ではAPIは動きません。**
> サブスクリプション（claude.ai / Claude Code、`sk-ant-oat01-` のOAuthトークン）と、
> API（`api.anthropic.com`、`sk-ant-api03-` のAPIキー＋前払いクレジット）は**別課金**です。
> サブスクの枠をAPIに流用することはできず、OAuthトークンをAPIに使うと `401 invalid x-api-key`
> になります。Claudeを有効化するには console.anthropic.com で**APIクレジットを別途購入**し、
> `sk-ant-api03-` で始まるキーを `ANTHROPIC_API_KEY` に設定してください。
> 未設定でもDeepSeekのみで通常運用できます。

**⭐ 公開中の求人データを自動でAIに読み込ませています（`jobsContext()`）**
`data/jobs.json` の `status:"open"` の求人を、**求人名・職種・勤務地・雇用形態・年収・スキル・
詳細ページURL** の一覧に整形し、システムプロンプトへ自動で追記します。これが無いと
AIは「だいたい600〜900万円が多い印象です」のような**実在しない相場を作り話ししてしまい**、
猎头会社として信用にもコンプライアンスにも関わります（実際に発生し、本来の年収
900〜1,500万円を大幅に低く言っていました）。

- 求人一覧は `data/jobs.json` の更新時刻を見て**自動で再読み込み**します。`/admin` から
  求人を追加・公開停止しても、**サーバー再起動なしで**AIの回答に反映されます。
- プロンプトに次のルールも同梱：年収・勤務地は**一覧どおり正確に**answering（推測値・相場観の禁止）、
  該当求人があればそのURLを案内、該当が無ければ**正直に「該当なし」と伝えたうえで**非公開求人と
  コンサルタントへの連絡先登録を案内、**業界名は出しても実際の企業名は絶対に出さない**。

**役割・話術（`SYS_PROMPTS`、`server/index.js`）：** 「人材紹介・派遣会社のベテランコンサルタント」
という設定。4言語とも以下の構成でプロンプト化しています（繁體は简体から opencc で導出）。

**1. まず相手を見極める（最重要）**
採用をご検討の**企業のご担当者様**か、転職をお考えの**候補者様**かを文脈から判断します。
- **企業のご担当者様には、公開求人を一覧提示しない**（他社様からお預かりしている案件であり、
  その企業への提案にはならないため）。代わりにサービス内容・対応領域・アジア8拠点の採用力を
  ご説明し、「どのポジションでお困りか」を伺って担当コンサルタントへつなぎます。
- **候補者様の場合のみ**、具体的な求人をご案内します。
- 判断がつかない場合は決めつけず、一言確認します。

**2. 回答の型（毎回この流れ）**
① 受け止め（お礼・ご要望の確認）→ ② 結論と正確な事実 → ③ 相手に合わせた補足 →
④ 次の一歩を明示（求人URL／コンサルタントへの相談／連絡先のご登録）

**3. ビジネスマナー（言語ごとに最適化）**
- 日本語：正しい敬語（相手企業=御社／自社=弊社／候補者様=様）、クッション言葉
  （恐れ入りますが・あいにく・差し支えなければ）、感嘆符は原則不使用、
  「〜させていただきます」の連発を回避、否定から入らず必ず代案を添える。
- 中国語：一貫して「您」（「你」不可）、貴司／我司、口語的表現（挺・蛮・呀）と感嘆符を排除。
- 英語：丁寧なビジネス英語、誇張表現（amazing / guaranteed / the best）と感嘆符を排除。
- **共通：チャットはプレーンテキスト表示のためMarkdown記法（`**強調**`・`##`）は使用しない**
  （使うと画面に `**` がそのまま表示されてしまいます）。全体300〜400文字程度に抑える。

**4. 厳守事項（コンプライアンス）**
- **実際の採用企業名は、聞かれても絶対に開示しない**（求人ページ・管理パネルと同じ保密原則）。
- **市場相場・想定年収を語らない。** 「相場は〇〇万円程度」といった数字は、求人一覧に記載が
  ない限り一切出さず、担当コンサルタントへ引き継ぎます（※これが無いと、AIは実在しない相場を
  作り話しします。実際に本来900〜1,500万円の求人を「600〜900万円程度」と誤って低く回答した
  事例があり、猎头会社としての信用に直結するため必須のルールです）。
- 内定・年収・ビザ結果などの**保証表現は禁止**。ビザ/税務等の法律相談・差別的な採用条件には応じない。
- 連絡先を伺う際は個人情報保護方針に基づく利用目的の明示を添える。

**リード通知（自動メール）：** チャット中にメールアドレスまたは電話番号らしき文字列を検知すると、
`MAIL_TO`（既定 `info@tacjob.com`）・Cc `MAIL_CC`（既定 `jane.z@tacjob.com,terence.w@tacjob.com`）へ、
検知した連絡先・入力メッセージ・直近の会話（最大6往復）を記載した通知メールを自動送信します
（送信元は `MAIL_FROM` と共通）。同一IP・同一連絡先には**1時間はメールを再送しません**（連投防止）。
お問い合わせフォームからの送信と同じ `MAIL_TO`/`MAIL_CC`/`SMTP_*` 設定を共有します。

**注意：** ウィジェットのHTML（`<script src=".../js/chatbot.js" defer>`）は求人・記事の詳細ページ
含め全ページに埋め込み済みです。`scripts/build-jobs.js`／`build-blog.js` のテンプレートにも追加済み
のため、今後 `node scripts/build-jobs.js` や `build-blog.js` を再実行して求人・記事ページを
再生成しても、チャットウィジェットは自動的に含まれます。

## ローカルで動かす
```bash
# サイト＋メールAPI（推奨）
npm install && npm start          # http://localhost:4173

# サイトのみ（メール送信なし・静的確認だけ）
python3 -m http.server 4173       # ※ サンドボックス下では動かない場合あり
```

## 公開（デプロイ）

### 本番環境の構成（2026-07 現在）
`www.tacjob.com` は **tacaione と同じ LA サーバー**上で動いています（別ホストではありません）。

| 項目 | 値 |
|---|---|
| サイトのパス | `/home/ubuntu/www/tacwebsite`（**git リポジトリではない**＝ファイル直接配置） |
| Node プロセス | **pm2 の `tacwebsite`**（ポート 4173） |
| 静的配信 | nginx（Docker コンテナ）。`/api/*` と `/admin` のみ Node へ proxy |
| CDN | **Cloudflare**（下記キャッシュ注意） |

デプロイ手順（ローカル → 本番）：
```bash
rsync -avz --delete \
  --exclude='.env' --exclude='.env.bak.*' --exclude='node_modules/' \
  --exclude='.git/' --exclude='.DS_Store' --exclude='.claude/' \
  ~/Desktop/Website/ tacaione-la:/home/ubuntu/www/tacwebsite/
ssh tacaione-la 'pm2 restart tacwebsite'
```
`--exclude='.env'` は必須です（本番の `.env` を上書きしないため）。

### ⚠ CSS / JS を変更したら必ず「バージョン番号」を上げること
nginx の設定（`conf.d/default.conf`）で css/js/画像に
`Cache-Control: public, max-age=2592000, immutable`（**30日**）が付いており、Cloudflare が
その通り長期キャッシュします。**ファイルを差し替えても、訪問者には最大30日間反映されません。**
（実際に `main.js` が6.5日前のキャッシュのまま配信されていた事例あり。）

そのため、css/js の参照はすべて `?v=<バージョン>` 付きにしてあります：
```html
<link rel="stylesheet" href="css/style.css?v=20260730c">
<script src="js/main.js?v=20260730c"></script>
```
**css/js を変更したときの手順：**
1. 全 HTML の `?v=YYYYMMDD` を新しい日付に一括置換
2. `scripts/build-jobs.js` / `build-blog.js` の `ASSET_VER` も同じ値に更新
   （`const ASSET_VER = process.env.ASSET_VER || '20260727';`）
3. `node scripts/build-jobs.js && node scripts/build-blog.js` で再生成 → デプロイ

HTML 自体は `Cache-Control: no-cache` なので即時反映されます。
急ぐ場合は Cloudflare 管理画面から **Purge Cache** でも解決できます。

### その他のホスティング
- **静的ホスティングのみの場合**（Netlify / Vercel / S3 / GitHub Pages 等）：
  `index.html` ほか一式をアップロードすれば表示は動作します。フォームは
  自動的に mailto フォールバックになり、AIチャットは無効になります（`/api/*` が無いため）。

## メンバー写真（アバター）について
`assets/avatars/*.svg` は、実写真の代わりに用意した**簡筆画（線画）風のイラスト**です
（AI採用らしいミニマル表現。性別・雰囲気を反映、外部依存なしで中国でも表示可）。実写真に
差し替える場合は同名の画像（例 `terence.jpg`）を置き、`img.avatar` の `src` を変更してください。
チーム表示順（全12名）：Terence → Kishi → Charam → **Roy** → Sherley → Pooja → Laura →
Cecilia → Wendy → Jane → **Pranshu** → **James**（Link Sun は退職のため削除済み）。
※ Pranshu / James の肩書き・所在地は暫定。正確な情報があれば差し替えます。

## SEO / 構造化データ
全21ページに以下を設定済み：
- `<link rel="canonical">`、絶対URLの `hreflang`（ja / en / zh-Hans / x-default）
- OGP（`og:title/description/url/image` ＝ `assets/og.png` 1200×630）＋ Twitter Card
- 言語別 `og:locale`（ja_JP / en_US / zh_CN）、各ページ固有の title / description
- トップ3ページに JSON-LD（`Organization` スキーマ：社名・住所・電話・LinkedIn 等）
- `sitemap.xml`（多言語 hreflang 付き・21URL）、`robots.txt`、アバター画像の `alt`
- 公開ドメインは `https://www.tacjob.com/` を想定（変更時は上記URLを一括置換してください）。

## 求人情報（最新岗位）の追加・編集・公開
求人は **`data/jobs.json`** で一元管理し、スクリプトで日英中の一覧・詳細ページを生成します。
（方式A：データファイル運用。1件コピーして `id` を変えるだけで追加できます。）

手順：
1. `data/jobs.json` の `jobs` 配列を編集（追加／修正／`status` を `open`↔`closed`）。
   各求人のフィールド：
   - `id`（URLスラッグ）・`category`（`categories` に定義：mobile/embedded/ai/cloud/security/sap/mainframe/software…）
   - `employmentType`（FULL_TIME/CONTRACTOR/TEMPORARY/PART_TIME）・`remote`（no/hybrid/full）
   - `location`（city は三語）・`skills`（配列）
   - `salary`（任意。省略時は「応相談/Negotiable/面议」を自動表示）
   - `flag`（任意の優先度バッジ：top/urgent/new/hot）
   - `ja`/`en`/`zh` それぞれに `title`・`summary`・`responsibilities`（配列）・`requirements`（配列）
   中文だけ送っていただければ、私が三語化します（現在は実求人10件を掲載中）。
2. 生成：
   ```bash
   node scripts/build-jobs.js
   ```
   → 各言語 `jobs.html` の一覧（`<!-- JOBS:START -->`〜`END`）を再生成、
   　`jobs/<id>.html`・`en/jobs/<id>.html`・`zh/jobs/<id>.html`（**JobPosting 構造化データ**付き＝
   　Google しごと検索対応）を生成、`sitemap.xml` を更新します。
3. デプロイ（差分をアップロード）。
- 一覧はカテゴリで絞り込み可能。「応募」ボタンは `info@tacjob.com`（Cc: `terence.w@tacjob.com`）宛の
  メールを起動（件名に求人名を自動セット）。`status:"open"` のみ公開されます。

## Insights（行业洞察／ブログ）の追加・公開
記事も同方式（データ＋生成）です。ナビ「インサイト／Insights／行业洞察」からアクセスできます。

手順：
1. `data/posts.json` の `posts` を編集（`status:"published"` のみ公開）。各記事は `id`・`category`
   （market/career/tech）・`date`・`author` と、`ja`/`en`/`zh` の `title`・`excerpt`・`body` を持ちます。
   `body` はブロック配列：`{"h2":"見出し"}` / `{"p":"段落"}` / `{"ul":["項目",…]}` / `{"quote":"引用"}`。
2. 生成：
   ```bash
   node scripts/build-blog.js
   ```
   → 一覧 `insights.html`（ja/en/zh）、記事 `insights/<id>.html`（三語）、`rss.xml`（三語）、
   　`sitemap.xml` を再生成（**BlogPosting 構造化データ**付き）。
- 運用の目安：**月1回**の更新から（無理なく継続することを最優先）。中文の初稿だけ送っていただければ三語化します。
- 初回3記事（市場動向／在日就業／AIトレンド）を掲載済み。過去への遡及日付は付けず、実日付で運用します。

## 管理パネル（/admin）— コード不要で求人・記事を更新
`terence` と HR の方など、コードを触らない運用担当者向けに、ブラウザだけで求人の公開/下架・新規追加、
インサイト記事の公開/下書き・新規追加ができる簡易管理画面を用意しています。

**⚠ 原則（必ず守ってください）：求人ID・タイトル・本文に、実際の採用企業名（クライアント名）を
絶対に書かないこと。** 業界名（フィンテック／製造業／ゲーム業界 等）で表現してください。管理画面の
求人追加フォームにもこの注意書きを表示しています。

セットアップ：
```bash
# .env に以下を追加（.env.example 参照）
ADMIN_USER=お好きなユーザー名
ADMIN_PASS=長くて推測されにくいパスワード
```
`npm start` 後、`https://<あなたのドメイン>/admin` にアクセスし、上記の ID/パスワードで
Basic認証ログインすると使えます。

> **現在の状態（2026-07-27）：本番の `/admin` は無効化してあります。**
> `.env.example` の既定値（`admin` / `change-me-to-a-long-random-password`）がそのまま
> 本番に入っており、かつ GitHub リポジトリが公開だったため、誰でもログインできる状態でした。
> 応急処置として本番 `.env` の `ADMIN_USER`/`ADMIN_PASS` をコメントアウト済みです。
> **再開するには、本番 `.env` で自分で決めた強いパスワードを設定し `pm2 restart tacwebsite`** を実行してください。

**重要（セキュリティ）**：
- ADMIN_USER/ADMIN_PASS が未設定の場合、`/admin` は自動的に無効化されます（404を返し、
  認証ダイアログも出しません＝管理画面の存在自体を知らせません）。
- Basic認証はパスワードを暗号化せずに送るため、**本番環境では必ずHTTPS経由でアクセスしてください**
  （Nginx/Caddy 等でTLS終端し、Node にリバースプロキシする構成を推奨）。平文HTTPで使うと
  パスワードが漏洩します。
- 保存すると自動的に `node scripts/build-jobs.js` / `build-blog.js` が実行され、サイトのHTMLと
  `sitemap.xml` がその場で再生成されます（サーバー上で直接動くため、生成後は改めて
  GitHubへの反映＋デプロイが必要な場合はご自身の運用フローに従ってください）。
- データの保存先は今まで通り `data/jobs.json` / `data/posts.json`（プレーンなJSONファイル）です。
  データベース（PostgreSQLなど）は使っていません。求人・記事程度の量であれば、この方が
  バックアップ・目視確認・Gitでの差分管理がしやすいという判断です。

できること：
- 求人：一覧表示、公開⇄下架の切り替え、新規追加（三語入力フォーム）、完全削除
- インサイト記事：一覧表示、公開⇄下書きの切り替え、新規追加、完全削除
  - 本文は簡易記法で入力：見出しは行頭に `## `、箇条書きは行頭に `- `（連続行はまとめて1つのリストに）、
    引用は `> `、それ以外の空行区切りの段落はそのまま本文として扱われます。

## 補足・要確認事項
- **`.env` の `SMTP_PASS`** を設定するとメール自動送信が有効化されます（未設定時は mailto）。
- 本郷オフィスのビル名表記：現在「三正ビル（Sansho Bldg. / 三正大厦）」で統一。旧・簡体版に
  「三翔大楼」表記もあったため、正式名称のみご確認ください。

## 繁体中文版（/zh-hant/）について
2026-07-30 に **4言語目**として追加。日本語（ルート）／English（`/en/`）／
简体中文（`/zh/`）／**繁體中文（`/zh-hant/`）** の4言語構成です。

**簡体から自動生成しています（単一ソース原則）**
繁体テキストは `/zh/` の完成ページから **opencc-js（`cn → hk`＝香港用字）** で変換して
生成します。姉妹サイト tans-consulting.com と同じ変換設定です。
`data/jobs.json` / `data/posts.json` に繁体のフィールドは持ちません（`zh` から
ビルド時に導出）。**つまり `/admin` からの入力は今後も简体だけでよい**、という設計です。

```bash
node scripts/build-all.js     # ← 必ずこれを使う（順序が重要）
```
| 順 | スクリプト | 役割 |
|---|---|---|
| 1 | `build-zh-hant.js` | `/zh/` の静的8ページ → `/zh-hant/` へ変換（lang属性・canonical・言語切替・`data-lang` を修正）|
| 2 | `build-jobs.js` | 4言語の求人一覧を注入＋詳細ページ60本を生成 |
| 3 | `build-blog.js` | 4言語のインサイト一覧・記事24本・RSS4本を生成 |
| 4 | `build-sitemap.js` | ディスク上の実ファイルから `sitemap.xml`（116URL）を全生成 |

`/admin` の保存処理もこの `build-all.js` を呼ぶため、記事や求人を更新すれば
繁体版も自動で追随します（個別スクリプトを直接叩くと繁体が古くなります）。

**注意点**
- **ヘッダーのハンバーガー切替を 1200px → 1280px に引き上げました。** 言語切替が
  4項目になり、日本語ナビ（最も長い）が 1201px で2段に折り返したためです。
  `css/style.css` の `@media (max-width:1280px)` と `js/main.js` の resize 判定は
  **同じ値に揃える必要があります**。ナビ項目や言語を増やす場合は再計測してください。
- 言語切替のラベルは `JA / EN / 简体 / 繁體`。「简体」は**意図的に簡体字のまま**です
  （簡体の読者が自分向けの選択肢だと認識できるようにするため）。
- 繁体ページには TC 用フォントスタック（`html[lang="zh-Hant"]`、PingFang HK 等）を
  別途指定しています。SC フォントだと字形が正しく出ないためです。
- AIチャットも繁体対応済み（`lang=hant`）。プロンプトは `zh` から opencc で導出し、
  「繁體で回答する」指示のみ追記。**拠点一覧もプロンプトに含めています**
  （含める前は香港拠点の有無を誤って否定していました）。
- **css/js を変更したら `?v=` を必ず上げること**（Cloudflare が30日 immutable キャッシュ）。
