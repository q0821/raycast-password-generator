# Password Generator for Raycast

隨機生成安全密碼的 Raycast 外掛，一次生成五種風格，選一組按 Enter 就複製。

## 功能

- 一次生成五種風格：高強度（含符號）、無易混淆字元、純英數、Passphrase、數字 PIN
- 在指令上方輸入 8 到 64 的整數，立即調整高強度、無易混淆字元及純英數密碼的長度。清空欄位即回到預設長度，Passphrase 和 PIN 各自維持原來的長度。
- 每組密碼附熵值（bits）強度標籤，熵值按實際生成方式計算，不灌水
- Passphrase 使用 [EFF Short Wordlist](https://www.eff.org/dice)（1296 字），6 個單字約 69 bits
- `Enter` 複製（concealed 模式，不進剪貼簿歷史）、`⌘Enter` 直接貼上、`⌘R` 全部重新生成
- 亂數來源為 Node.js 的 `crypto.randomInt`，密碼學安全（非 `Math.random`）

## 安裝

這個外掛沒有上架 Raycast Store，直接從原始碼安裝：

```bash
git clone https://github.com/q0821/raycast-password-generator.git
cd raycast-password-generator
npm install
npm run dev
```

`npm run dev` 會以開發模式把外掛載入 Raycast，載入完成後就可以按 `Ctrl+C` 停掉指令，外掛會以本機外掛的形式留在 Raycast 裡繼續使用。

之後在 Raycast 輸入 `Generate Password` 即可呼叫。

### 需求

- [Raycast](https://www.raycast.com/)（macOS）
- Node.js 20 以上

## 偏好設定

在 Raycast 的 Extensions 設定頁可調整：

- 預設密碼長度：高強度、無易混淆字元及純英數密碼的長度（8 到 64 碼，預設 16 碼）
- PIN 長度：數字 PIN 的位數（4 到 12，預設 6）

## 安全性說明

- 所有亂數皆來自 `crypto.randomInt`（CSPRNG），生成含必要字元類別的密碼時採 rejection sampling，維持均勻分布
- 複製使用 Raycast 的 `concealed` 模式，支援的剪貼簿管理工具不會留下紀錄
- 密碼只存在於當前視窗的記憶體中，不寫入任何檔案或網路

## License

MIT
