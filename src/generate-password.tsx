import {
  Action,
  ActionPanel,
  Clipboard,
  Color,
  getPreferenceValues,
  Icon,
  List,
  showHUD,
} from "@raycast/api";
import { randomInt } from "crypto";
import { useCallback, useState } from "react";
import { WORDS } from "./wordlist";

interface Preferences {
  defaultLength: string;
  pinLength: string;
}

// ---------- 字元集 ----------
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";
const SYMBOLS = "!@#$%^&*()-_=+[]{};:,.<>?";

// 排除易混淆字元：0/O、1/l/I、5/S、8/B
const UNAMBIGUOUS =
  "abcdefghjkmnpqrstuvwxyz" +
  "ACDEFGHJKMNPQRTUVWXY" +
  "234679" +
  "!@#$%&*-_=+?";

// Passphrase 的單字數（EFF short wordlist 每字約 10.34 bits）
const PASSPHRASE_WORD_COUNT = 6;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 64;

// ---------- 生成邏輯（皆使用 crypto.randomInt，密碼學安全） ----------
function pick(charset: string): string {
  return charset[randomInt(charset.length)];
}

// rejection sampling：整組均勻隨機生成，缺任一必要字元類別就整組重來，
// 分布維持均勻（比「先塞一個再打亂」更接近顯示的熵值）
function generateWithClasses(length: number, classes: string[]): string {
  const all = classes.join("");
  for (;;) {
    let out = "";
    for (let i = 0; i < length; i++) out += pick(all);
    if (classes.every((c) => [...out].some((ch) => c.includes(ch)))) return out;
  }
}

function generateStrong(length: number): string {
  return generateWithClasses(length, [LOWER, UPPER, DIGITS, SYMBOLS]);
}

function generateAlphanumeric(length: number): string {
  return generateWithClasses(length, [LOWER, UPPER, DIGITS]);
}

function generateUnambiguous(length: number): string {
  const chars: string[] = [];
  while (chars.length < length) chars.push(pick(UNAMBIGUOUS));
  return chars.join("");
}

function generatePin(length: number): string {
  const chars: string[] = [];
  while (chars.length < length) chars.push(pick(DIGITS));
  return chars.join("");
}

function generatePassphrase(wordCount = PASSPHRASE_WORD_COUNT): string {
  const words: string[] = [];
  for (let i = 0; i < wordCount; i++) {
    const w = WORDS[randomInt(WORDS.length)];
    words.push(w.charAt(0).toUpperCase() + w.slice(1));
  }
  return words.join("-") + "-" + String(randomInt(10, 100));
}

// ---------- 強度估算（粗略的熵值） ----------
function entropyBits(password: string, poolSize: number): number {
  return Math.round(password.length * Math.log2(poolSize));
}

// Passphrase 的熵取決於「字庫大小 ^ 單字數」，不能用字元長度估算
function passphraseBits(wordCount: number): number {
  // 尾碼是 10–99 的兩位數，共 90 種
  return Math.round(wordCount * Math.log2(WORDS.length) + Math.log2(90));
}

function strengthTag(bits: number): { value: string; color: Color } {
  if (bits >= 80) return { value: `很強 · ${bits} bits`, color: Color.Green };
  if (bits >= 60) return { value: `強 · ${bits} bits`, color: Color.Yellow };
  if (bits >= 40) return { value: `中等 · ${bits} bits`, color: Color.Orange };
  return { value: `弱 · ${bits} bits`, color: Color.Red };
}

// ---------- 組出所有項目 ----------
interface PasswordItem {
  id: string;
  title: string;
  subtitle: string;
  password: string;
  icon: Icon;
  bits: number;
}

function buildPasswordItems(length: number): PasswordItem[] {
  const strong = generateStrong(length);
  const alnum = generateAlphanumeric(length);
  const unamb = generateUnambiguous(length);

  return [
    {
      id: "strong",
      title: strong,
      subtitle: `高強度（含符號，${length} 字元）`,
      password: strong,
      icon: Icon.Lock,
      bits: entropyBits(strong, (LOWER + UPPER + DIGITS + SYMBOLS).length),
    },
    {
      id: "unambiguous",
      title: unamb,
      subtitle: `無易混淆字元（排除 0/O/1/l 等）`,
      password: unamb,
      icon: Icon.Eye,
      bits: entropyBits(unamb, UNAMBIGUOUS.length),
    },
    {
      id: "alphanumeric",
      title: alnum,
      subtitle: `純英數（適合不接受符號的系統）`,
      password: alnum,
      icon: Icon.Text,
      bits: entropyBits(alnum, (LOWER + UPPER + DIGITS).length),
    },
  ];
}

function buildPassphraseAndPinItems(pinLength: number): PasswordItem[] {
  const phrase = generatePassphrase();
  const pin = generatePin(pinLength);

  return [
    {
      id: "passphrase",
      title: phrase,
      subtitle: `Passphrase（${PASSPHRASE_WORD_COUNT} 個單字，好記好唸）`,
      password: phrase,
      icon: Icon.Book,
      bits: passphraseBits(PASSPHRASE_WORD_COUNT),
    },
    {
      id: "pin",
      title: pin,
      subtitle: `數字 PIN（${pinLength} 位）`,
      password: pin,
      icon: Icon.Calculator,
      bits: entropyBits(pin, DIGITS.length),
    },
  ];
}

// ---------- UI ----------
export default function Command() {
  const prefs = getPreferenceValues<Preferences>();
  const defaultLength = clamp(
    parseInt(prefs.defaultLength, 10) || 16,
    MIN_PASSWORD_LENGTH,
    MAX_PASSWORD_LENGTH,
  );
  const pinLength = clamp(parseInt(prefs.pinLength, 10) || 6, 4, 12);

  const [passwords, setPasswords] = useState(() => ({
    length: defaultLength,
    items: buildPasswordItems(defaultLength),
  }));
  const [hasInvalidLength, setHasInvalidLength] = useState(false);
  const [passphraseAndPin, setPassphraseAndPin] = useState(() =>
    buildPassphraseAndPinItems(pinLength),
  );

  const changeLength = useCallback(
    (text: string) => {
      const length = parseLength(text, defaultLength);
      setHasInvalidLength(length === null);
      if (length !== null) {
        setPasswords({ length, items: buildPasswordItems(length) });
      }
    },
    [defaultLength],
  );

  const regenerate = useCallback(() => {
    setPasswords({
      length: passwords.length,
      items: buildPasswordItems(passwords.length),
    });
    setPassphraseAndPin(buildPassphraseAndPinItems(pinLength));
  }, [passwords.length, pinLength]);

  const items = [...passwords.items, ...passphraseAndPin];

  return (
    <List
      filtering={false}
      throttle={false}
      onSearchTextChange={changeLength}
      searchBarPlaceholder={`輸入密碼長度（${MIN_PASSWORD_LENGTH} 到 ${MAX_PASSWORD_LENGTH} 碼），留空用預設 ${defaultLength} 碼`}
    >
      {hasInvalidLength ? (
        <List.EmptyView
          title={`請輸入 ${MIN_PASSWORD_LENGTH} 到 ${MAX_PASSWORD_LENGTH} 的整數`}
        />
      ) : (
        items.map((item) => {
          const tag = strengthTag(item.bits);
          return (
            <List.Item
              key={item.id}
              icon={item.icon}
              title={item.title}
              subtitle={item.subtitle}
              accessories={[{ tag: { value: tag.value, color: tag.color } }]}
              actions={
                <ActionPanel>
                  <Action
                    title="複製到剪貼簿"
                    icon={Icon.Clipboard}
                    onAction={async () => {
                      // concealed：不會留在剪貼簿歷史工具中（支援的 App 會遵守）
                      await Clipboard.copy(item.password, { concealed: true });
                      await showHUD("已複製 ✓");
                    }}
                  />
                  <Action.Paste
                    title="貼到最前面的 App"
                    content={item.password}
                  />
                  <Action
                    title="重新生成"
                    icon={Icon.ArrowClockwise}
                    shortcut={{ modifiers: ["cmd"], key: "r" }}
                    onAction={regenerate}
                  />
                </ActionPanel>
              }
            />
          );
        })
      )}
    </List>
  );
}

function parseLength(text: string, defaultLength: number): number | null {
  const input = text.trim();
  if (input === "") return defaultLength;
  if (!/^\d+$/.test(input)) return null;

  const length = Number(input);
  if (length < MIN_PASSWORD_LENGTH || length > MAX_PASSWORD_LENGTH) return null;
  return length;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
