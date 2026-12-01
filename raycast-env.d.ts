/// <reference types="@raycast/api">

/* 🚧 🚧 🚧
 * This file is auto-generated from the extension's manifest.
 * Do not modify manually. Instead, update the `package.json` file.
 * 🚧 🚧 🚧 */

/* eslint-disable @typescript-eslint/ban-types */

type ExtensionPreferences = {
  /** 預設密碼長度 - 高強度、無易混淆字元及純英數密碼的預設長度 */
  "defaultLength": string,
  /** PIN 長度 - 數字 PIN 的位數 */
  "pinLength": string
}

/** Preferences accessible in all the extension's commands */
declare type Preferences = ExtensionPreferences

declare namespace Preferences {
  /** Preferences accessible in the `generate-password` command */
  export type GeneratePassword = ExtensionPreferences & {}
}

declare namespace Arguments {
  /** Arguments passed to the `generate-password` command */
  export type GeneratePassword = {}
}

