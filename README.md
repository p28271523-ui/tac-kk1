# Tech Alliance Consultancy（Tech Alliance株式会社 / TAC TOKYO）コーポレートサイト

IT・エンジニア領域に特化した人材紹介・人材派遣会社のコーポレートサイト。
**日本語・英語・簡体中文の3言語**、多ページ構成、静的HTML/CSS/JS（ビルド不要）で構築。
既存サイト（tacjob.com / Odoo）の内容を踏襲し、日本のIT猎头・人材派遣会社らしい
デザインへ刷新しました。ヘッダー右上の **JA / EN / 中文** で言語を切り替えられます。

- 日本語：ルート直下（`index.html` など）
- English：`/en/`
- 简体中文：`/zh/`

お問い合わせフォームは、同梱の Node バックエンドで **info@tacjob.com（Cc: terence.w@tacjob.com）**
へ自動送信できます（未設定時は自動的に mailto フォールバック）。

## 主な掲載事項
- **労働者派遣事業許可番号：派13-318670**（取得済み）を全ページに掲載。
- 有料職業紹介事業許可番号：13-ユ-317654。
- ※プライバシーマーク（旧 0118-01-043493）は実在しないため**全ページから削除済み**。

## ページ構成（各言語 7ページ／計21ページ）
| ファイル | 内容 |
|---|---|
| `index.html` | トップ（ヒーロー、理念、企業/求職者、サービス概要、選ばれる理由、許認可、CTA）|
| `services.html` | サービス（人材紹介・ヘッドハンティング／エグゼクティブサーチ／人材派遣）|
| `company.html` | 会社概要（代表メッセージ、ビジョン/ミッション、バリュー、会社情報、メンバー紹介）|
| `jobs.html` | 求人情報（専門領域、応募の流れ、選ばれる理由）|
| `contact.html` | お問い合わせ（フォーム＋全拠点情報）|
| `privacy-policy.html` | 個人情報保護方針 |
| `privacy-handling.html` | 個人情報のお取扱いについて |
| `en/*` `zh/*` | 上記7ページの英語版・簡体中文版（`../css` `../js` `../assets` を共有参照）|
| `css/style.css` | 共通スタイル（デザインシステム・言語切替・レスポンシブ）|
| `js/main.js` | ナビ開閉・スクロール演出・数値カウント・フォーム送信（日英中対応）|
| `server/index.js` | 静的配信＋お問い合わせメール送信API（`/api/contact`）|
| `assets/favicon.svg` | ファビコン／ロゴマーク |

3言語は相互に `hreflang` を設定済み。ヘッダーの言語切替で相互に行き来できます
（例：`index.html` ⇄ `en/index.html` ⇄ `zh/index.html`）。

## 中国大陸での表示について
中国本土でブロックされる **Google Fonts は使用していません**。フォントは各OSの
システムフォント（中国語：PingFang SC / Microsoft YaHei 等）にフォールバックするため、
中国大陸からも高速・確実に表示されます。外部依存は無く、全ページ自己完結です。

## お問い合わせフォーム＝メール自動送信の設定
フォーム送信は `server/index.js` の `POST /api/contact` が受け、SMTP でメール送信します。
宛先 **info@tacjob.com**、Cc **terence.w@tacjob.com**、送信元 **HRadmin@tacjob.com**（阿里企业邮箱）。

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
- `SMTP_HOST`（既定 `smtp.mxhichina.com` ／ 別候補 `smtp.qiye.aliyun.com`）, `SMTP_PORT`（465/SSL）
- `SMTP_USER`（`HRadmin@tacjob.com`）, **`SMTP_PASS`（要設定）**
- `MAIL_TO`（`info@tacjob.com`）, `MAIL_CC`（`terence.w@tacjob.com`）

セキュリティ上の注意：
- パスワードをフロント（HTML/JS）に書くと全公開で漏洩します。必ずサーバー側 `.env` のみで管理してください。
- チャット等で共有したパスワードは**変更（ローテーション）を推奨**します。可能なら送信専用のアプリ用パスワードを利用してください。
- `SMTP_PASS` 未設定でもサイトは動作し、フォームは自動的に **mailto フォールバック**（宛先 info、Cc terence.w）になります。
- 迷惑メール対策のハニーポット（`_gotcha`）と簡易レート制限を実装済み。

## ローカルで動かす
```bash
# サイト＋メールAPI（推奨）
npm install && npm start          # http://localhost:4173

# サイトのみ（メール送信なし・静的確認だけ）
python3 -m http.server 4173       # ※ サンドボックス下では動かない場合あり
```

## 公開（デプロイ）
- **メール自動送信を使う場合**：Node が動くホスティング（自社サーバー / 阿里云ECS /
  Render / Railway / Fly.io 等）に一式を置き、`npm install` 後に `node server/index.js`
  を常駐（PM2 / systemd 等）。`.env` を配置。ドメインは `tacjob.com` を想定。
- **静的ホスティングのみの場合**（Netlify / Vercel / S3 / GitHub Pages 等）：
  `index.html` ほか一式をアップロードすれば表示は完全に動作します。フォームは
  自動的に mailto フォールバックになります（実サーバー送信が必要なら上記 Node 構成へ）。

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

**重要（セキュリティ）**：
- ADMIN_USER/ADMIN_PASS が未設定の場合、`/admin` は自動的に無効化されます（404扱い）。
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
