# Sleep Timeline

[sleep.mugisus.me](https://sleep.mugisus.me) は、前日の正午から当日の正午までの睡眠を日本時間で表示します。新しい日付が上に並び、記録がない日も1行残ります。Astro で静的なページを生成し、SolidJS と TanStack Virtual でスクロール位置に応じて表示する行を入れ替えます。

## 開発

Node.js 22.23.4 以上と npm を使います。

```sh
npm ci
npm run dev
```

クローン直後は730日分のサンプルを表示します。画面の「データを開く」で別の記録を選ぶと、ブラウザ内の Web Worker が読み込みます。ファイルは送信されず、再読み込みすると元の表示に戻ります。

## 掲載する記録の更新

公開したい Huawei Health の ZIP または変換済み JSON をローカルで指定します。暗号化された ZIP は事前に復号してください。

```sh
npm run import -- /path/to/export.zip
npm test
npm run build
npm run preview
```

変換処理は、日付・時間帯・睡眠段階だけを `private/timeline.json` に保存します。ローカルで別のファイルを取り込むと記録全体を置き換えます。

**公開したページからは全期間の記録を取得できます。** 元のエクスポート、`private/`、生成物の `dist/` は Git の管理対象外です。アカウント情報やデバイス情報を公開用データに追加しないでください。

## デプロイ

GitHub の `main` に push すると Cloudflare Workers Builds が自動でテストとビルドを実行し、成功した場合にだけ `dist/` を公開します。プレビュー用のデプロイは無効です。

本番では、ビルド時に Cloudflare KV の `sleep-mugisus-me` 名前空間から `timeline.json` を取得します。名前空間の ID は Workers Builds の `SLEEP_KV_NAMESPACE_ID` に設定します。取得や検証に失敗するとビルドが止まり、公開中のページは維持されます。

記録を更新するときは、ローカルで内容を確認した後に KV の同じキーを更新し、Workers Builds で `main` を再ビルドします。コードだけを更新するときは KV の操作は不要です。

## データ形式

Huawei Health の `Health detail data & description/` 配下にある JSON から、`type` が 9 の記録の `samplePoints` を読み取ります。正午をまたぐ区間は分割し、同じ段階の連続区間は結合します。重複する区間があれば変換を中止します。

変換済み JSON の例です。

```json
{"latest":"2026-01-01","rows":[[[720,780,0]],[]]}
```

`latest` は先頭行の日付です。`rows` は新しい順に1日ずつ並びます。各区間は `[開始分, 終了分, 睡眠段階]` で、前日の正午を0分とし、終了時刻を含みません。

| 値 | 睡眠段階 | Huawei のキー |
| --- | --- | --- |
| 0 | 深い睡眠 | `PROFESSIONAL_SLEEP_DEEP` |
| 1 | 浅い睡眠 | `PROFESSIONAL_SLEEP_SHALLOW` |
| 2 | REM睡眠 | `PROFESSIONAL_SLEEP_DREAM` |
| 3 | 覚醒 | `PROFESSIONAL_SLEEP_WAKE` |
| 4 | 昼寝 | `PROFESSIONAL_SLEEP_NOON` |
