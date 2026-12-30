// The mark, the publisher's name and the fonts. All of it is stored inside each report, so that a
// report looks the same on every computer.
import {existsSync,readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const HERE=path.dirname(fileURLToPath(import.meta.url)),font=n=>readFileSync(path.join(HERE,'assets',n)).toString('base64');
export const PUBLISHER={name:'Hexalab',place:'Luxembourg',site:'hexalab.dev',code:'github.com/samibs/ai-app-xray'};
// a hexagon seen from outside, and its solid content below the line where the scan has passed
export const mark=(ink='currentColor',back='none')=>`<svg viewBox="0 0 64 64" role="img" aria-label="AI App X-ray"><path d="M32 4 56.2 18v28L32 60 7.8 46V18Z" fill="${back}" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/><path d="M17 32h30v8.7L32 49.3 17 40.7Z" fill="${ink}"/><path d="M17 26.5v-3.2L32 14.7l15 8.6v3.2" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
// the same mark in thin lines, for the cover
export const outline=()=>`<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width=".55" stroke-linejoin="round"><path d="M32 4 56.2 18v28L32 60 7.8 46V18Z"/><path d="M32 8.6 52.2 20.3v23.4L32 55.4 11.8 43.7V20.3Z"/><path d="M17 32V23.3L32 14.7l15 8.6V32"/></g><path d="M17 32h30v8.7L32 49.3 17 40.7Z" fill="currentColor"/></svg>`;
export const fonts=()=>`@font-face{font-family:"Report Serif";src:url(data:font/woff2;base64,${font('serif.woff2')}) format("woff2");font-weight:200 900}@font-face{font-family:"Report Sans";src:url(data:font/woff2;base64,${font('sans.woff2')}) format("woff2");font-weight:200 900}`;
const TYPES={'.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp'};
// someone else's logo for the cover, stored inside the report as a picture
export function logo(file){if(!file)return null;const type=TYPES[path.extname(file).toLowerCase()];if(!existsSync(file))throw Error(`The logo “${file}” does not exist.`);if(!type)throw Error('The logo must be an SVG, PNG, JPG or WebP file.');return`data:${type};base64,${readFileSync(file).toString('base64')}`}
