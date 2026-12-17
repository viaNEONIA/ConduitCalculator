# 開発引き継ぎ

## 現状
- v0.1: Excelから計算式・ケーブル352件・配管67件を移植。
- Node.js で計算試験11,264ケースおよび保存済みExcel計算例の照合済み。
- GitHub Pages公開済み。Androidインストール・通信遮断時の動作はユーザー実機報告で合格。
- Phase 1：全マスタ11,783セル一致。16代表条件と5,000混在条件の独立数式比較、LibreOffice再計算5条件すべて合格。
- v0.1 Android追加操作試験9項目はユーザー報告で全合格。Microsoft Excelでの全条件比較は未完了。
- v0.2 Phase 2-A：配管断面図を追加。計算式・マスタは変更なし。断面配置自動試験合格、Android v0.2実機未確認。

## 次の優先事項
1. v0.2 Android実機試験（docs/ANDROID_PHASE2A_CHECKLIST.md）。
2. Phase 1検証結果（docs/PHASE1_TEST_REPORT.md）の確認、Microsoft Excelとの追加比較。
3. マスタ改訂管理・履歴・計算書出力。

## 構成
- index.html / style.css / app.js: UI
- calc.js: 計算ロジック
- section.js: 独立した断面図配置・描画
- tests/section.cjs: 断面図配置試験
- data.js: 元Excel参考マスタ・注意事項
- manifest.webmanifest / sw.js / icon-*.png: PWA
- test.cjs: オフライン計算試験（node test.cjs）
- tests/phase1.cjs: 独立数式実装と再計算結果の比較（node tests/phase1.cjs）

元Excelは再現検証用に別途保持。マスタの一次資料自体の正確性は未検証。
