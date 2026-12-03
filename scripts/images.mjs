// Generates optimized site images from assets-src/. Run with: npm run images
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const SRC = 'assets-src/nina.jpg'
const OUT = 'public/images'
// Square head-and-shoulders crop of the original 1402×1868 photo.
const SQUARE = { left: 90, top: 380, width: 1150, height: 1150 }

await mkdir(OUT, { recursive: true })

const square = () => sharp(SRC).rotate().extract(SQUARE)

for (const size of [400, 800]) {
  await square().resize(size, size).webp({ quality: 82 }).toFile(`${OUT}/nina-${size}.webp`)
}

// Open Graph card (1200×630) shown when the link is shared.
const W = 1200
const H = 630
const PHOTO = 430
const photo = await square()
  .resize(PHOTO, PHOTO)
  .composite([
    {
      input: Buffer.from(
        `<svg width="${PHOTO}" height="${PHOTO}"><rect width="${PHOTO}" height="${PHOTO}" rx="36" fill="#fff"/></svg>`,
      ),
      blend: 'dest-in',
    },
  ])
  .png()
  .toBuffer()

const text = `
<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="glow" cx="20%" cy="0%" r="80%">
      <stop offset="0" stop-color="#7c3aed" stop-opacity=".45"/>
      <stop offset="1" stop-color="#07080d" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="t" x1="0" x2="1">
      <stop offset="0" stop-color="#c4b5fd"/><stop offset=".5" stop-color="#7dd3fc"/><stop offset="1" stop-color="#6ee7b7"/>
    </linearGradient>
    <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="1" r="1" fill="#ffffff" fill-opacity=".07"/>
    </pattern>
  </defs>
  <rect width="${W}" height="${H}" fill="#07080d"/>
  <rect width="${W}" height="${H}" fill="url(#dots)"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <text x="80" y="250" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="76" font-weight="800" fill="#ffffff">Nina Repetto</text>
  <text x="80" y="320" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="38" font-weight="700" fill="url(#t)">Senior Software Engineer</text>
  <text x="80" y="390" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="26" fill="#a1a1aa">Frontend · Design systems · AI products</text>
  <text x="80" y="440" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="26" fill="#a1a1aa">Things I built that made it to production.</text>
  <rect x="${W - PHOTO - 90}" y="${(H - PHOTO) / 2 - 10}" width="${PHOTO + 20}" height="${PHOTO + 20}" rx="44" fill="#fde68a" transform="rotate(3 ${W - PHOTO / 2 - 80} ${H / 2})"/>
</svg>`

await sharp(Buffer.from(text))
  .composite([{ input: photo, left: W - PHOTO - 80, top: (H - PHOTO) / 2 }])
  .jpeg({ quality: 85, mozjpeg: true })
  .toFile(`${OUT}/og.jpg`)

console.log('Images written to', OUT)

// Mili easter-egg cutouts. Backgrounds are removed beforehand with:
//   swift scripts/cutout.swift assets-src/mili-N.jpg assets-src/cutouts/mili-N.png
for (let i = 1; i <= 5; i++) {
  await sharp(`assets-src/cutouts/mili-${i}.png`)
    .trim()
    .resize(640, 640, { fit: 'inside' })
    .webp({ quality: 82, alphaQuality: 90 })
    .toFile(`${OUT}/mili-${i}.webp`)
}
console.log('Mili cutouts written')
