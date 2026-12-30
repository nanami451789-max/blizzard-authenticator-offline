// 从 blizzard-authenticator.html 里抽取算法函数，跑 RFC 6238 公开测试向量。
// 如果重构了 blizzard-authenticator.html 里算法部分的函数名或标记注释，同步更新这里的抽取范围。
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, "..", "blizzard-authenticator.html"), "utf8");

const start = html.indexOf("function sha1");
const end = html.indexOf("/* ---------- 界面 ---------- */");
if (start < 0 || end < 0 || end <= start) {
  console.error("FAIL: 没能在 blizzard-authenticator.html 里定位算法代码段");
  process.exit(1);
}

const algoCode = html.slice(start, end);
const { totp, toBase32, hexToBytes } = new Function(
  algoCode + "\nreturn { totp, toBase32, hexToBytes };"
)();

// RFC 6238 测试密钥："12345678901234567890" 的十六进制写法，不是任何人的真实密钥
const key = hexToBytes("3132333435363738393031323334353637383930");

const cases = [
  ["epoch=59 的动态码", totp(key, 59), "94287082"],
  ["epoch=1111111109 的动态码", totp(key, 1111111109), "07081804"],
  ["Base32 转换", toBase32(key), "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"],
];

let failed = 0;
for (const [name, got, want] of cases) {
  if (got === want) {
    console.log(`PASS ${name}: ${got}`);
  } else {
    failed++;
    console.error(`FAIL ${name}: 得到 ${got}，期望 ${want}`);
  }
}

if (failed > 0) process.exit(1);
console.log("全部测试向量通过。");
