// Render the app's existing tower mark on a square launcher background.
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
try {
  const page = await browser.newPage();
  for (const [file, size, scale] of [
    ["icon-192", 192, 14],
    ["icon-512", 512, 14],
    ["maskable-512", 512, 12],
    ["apple-touch-icon", 180, 14],
  ]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="white">
 <rect width="512" height="512" fill="#00685e"/>
 <g transform="translate(256 256) scale(${scale}) translate(-14 -12)">
 <path d="M2 23V9l7-3v17zm18 0V10l6 3v10z"/>
 <path fill="#91ebd7" d="M10.5 23V4l8-3v22z"/>
 <path stroke="#00655b" stroke-width="2" stroke-dasharray="2 2" d="M5.5 11v10m9-14v14m8.4-6v6"/>
 </g></svg></body>`);
    await page.screenshot({ path: "public/" + file + ".png" });
  }
} finally {
  await browser.close();
}
