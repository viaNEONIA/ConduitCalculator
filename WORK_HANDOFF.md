# 開発引き継ぎ

## 現状
- v0.1: Excelから計算式・ケーブル352件・配管67件を移植。
- Node.js で計算試験11,264ケースおよび保存済みExcel計算例の照合済み。
- GitHub Pages公開済み。Androidインストール・通信遮断時の動作はユーザー実機報告で合格。
- Phase 1：全マスタ11,783セル一致。16代表条件と5,000混在条件の独立数式比較、LibreOffice再計算5条件すべて合格。
- Phase 1-B：2026-12-17、Android追加操作試験9項目をユーザー実機報告で全件合格。
- Microsoft Excelでの全条件比較、iOS実機、規程適合・メーカー資料の最新性確認は未完了。

## 次の優先事項
1. Phase 2の機能と優先順位を決定する（マスタ改訂管理・計算履歴・計算書出力等）。
2. 必要に応じてMicrosoft Excel実機との追加比較を実施する。
3. 変更後はPhase 1の回帰試験を再実行する。

## 構成
- index.html / style.css / app.js: UI
- calc.js: 計算ロジック
- data.js: 元Excel参考マスタ・注意事項
- manifest.webmanifest / sw.js / icon-*.png: PWA
- test.cjs: オフライン計算試験（node test.cjs）
- tests/phase1.cjs: 独立数式実装と再計算結果の比較（node tests/phase1.cjs）

元Excelは再現検証用に別途保持。マスタの一次資料自体の正確性は未検証。
