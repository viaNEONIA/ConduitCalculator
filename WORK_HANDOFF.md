# 開発引き継ぎ

## 現状
- v0.1: Excelから計算式・ケーブル352件・配管67件を移植。
- Node.js で計算試験11,264ケースおよび保存済みExcel計算例の照合済み。
- Excel全条件の再計算比較、実機UI・PWAインストール・オフライン動作は未確認。

## 次の優先事項
1. Android/PC実機試験（標準・高充填・検索・リセット・自動保存）。
2. Excelとの代表条件および境界値の照合、計算根拠と警告の確認。
3. マスタ改訂管理・履歴・計算書出力。

## 構成
- index.html / style.css / app.js: UI
- calc.js: 計算ロジック
- data.js: 元Excel参考マスタ・注意事項
- manifest.webmanifest / sw.js / icon-*.png: PWA
- test.cjs: オフライン計算試験（node test.cjs）

元Excelは再現検証用に別途保持。マスタの一次資料自体の正確性は未検証。
