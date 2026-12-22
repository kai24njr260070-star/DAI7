# DAI7 — 第7審査局 〜七日間の審査〜

Papers, Please 風の書類審査ゲームです。ブラウザで 1〜8人 (ソロ可) の協力プレイができます。
Cloudflare Workers + Durable Object で動きます。AI は使わず、審査対象はすべて手書きデータです。

## 遊び方

- 申請者の「本人確認書類」と「申請書」を見比べ、さらに窓口で名前・部屋番号・審査IDと日常会話を聞きます。
- 書類と会話に矛盾があれば「AI」、なければ「人間」と判定します。
- 全 7 日間、14 件の審査 (AI 9 件 / 人間 5 件) に挑戦します。
- iPad・スマホ・PC のタッチ操作とキーボードに対応しています。

## 開発

```bash
npm install
npx wrangler dev      # ローカル起動
npx wrangler deploy   # Cloudflare へデプロイ
```

- `src/worker.js` — Worker / Durable Object (GameHub)。部屋管理・通信・切断後の再接続 (resume) を担当。
- `src/cases.js` — 7 日分の審査ケースデータ。
- `index.html` / `client.js` / `style.css` / `fonts/` — クライアント (リポジトリ直下)。

## Cloudflare Pages

このリポジトリは Pages にそのまま接続できます (ビルドコマンドなし、出力ディレクトリはルート)。
Pages には `/ws` が無いので、Pages で開いた時は `client.js` の `WORKER_WS` (Worker の URL) に接続します。
Worker を別アカウントで動かす時は `WORKER_WS` を書き換えるか、URL に `?ws=wss://.../ws` を付けてください。
