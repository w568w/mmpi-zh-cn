import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const iconDirectory = resolve(root, "public/icons");

const source = Buffer.from(`
  <svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" fill="#087e9d"/>
    <rect x="92" y="82" width="328" height="348" rx="22" fill="#ffffff"/>
    <rect x="126" y="126" width="116" height="18" rx="4" fill="#18181b"/>
    <rect x="126" y="159" width="76" height="12" rx="3" fill="#71717a"/>
    <path d="M126 218H386M126 270H386M126 322H386M126 374H386" stroke="#d4d4d8" stroke-width="8"/>
    <path d="M132 346L188 287L244 306L300 230L356 254L386 204" fill="none" stroke="#a16207" stroke-width="18" stroke-linecap="square" stroke-linejoin="round"/>
    <rect x="123" y="337" width="18" height="18" fill="#087e9d"/>
    <rect x="179" y="278" width="18" height="18" fill="#087e9d"/>
    <rect x="235" y="297" width="18" height="18" fill="#087e9d"/>
    <rect x="291" y="221" width="18" height="18" fill="#087e9d"/>
    <rect x="347" y="245" width="18" height="18" fill="#087e9d"/>
    <rect x="377" y="195" width="18" height="18" fill="#087e9d"/>
  </svg>
`);

await mkdir(iconDirectory, { recursive: true });
for (const size of [192, 512]) {
  await sharp(source)
    .resize(size, size)
    .png({ compressionLevel: 9, palette: true })
    .toFile(resolve(iconDirectory, `icon-${size}.png`));
}

console.log(`Generated PWA icons in ${iconDirectory}`);
