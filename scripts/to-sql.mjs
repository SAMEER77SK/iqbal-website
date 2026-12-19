import { writeFileSync } from "node:fs";
import { shikwaBands } from "../src/data/shikwa.js";
import { jawabBands } from "../src/data/jawab.js";

// SQL ke liye ' aur \ escape karo, Windows line endings hatao
const esc = (s) =>
  (s ?? "").replace(/\r\n/g, "\n").replace(/\\/g, "\\\\").replace(/'/g, "''");

function toSql(bands, slug) {
  // Har number ka sirf ek band (Object.assign wala latest), number se sort
  const unique = new Map();
  bands.forEach((b) => unique.set(b.number, b));

  return [...unique.values()]
    .sort((a, b) => a.number - b.number)
    .map(
      (b) =>
        `INSERT INTO stanza (poem_id, number, urdu, roman_urdu, translation, status)\n` +
        `VALUES ((SELECT id FROM poem WHERE slug = '${slug}'), ${b.number},\n` +
        `'${esc(b.urdu)}',\n'${esc(b.romanUrdu)}',\nNULL, 'PUBLISHED');\n`
    )
    .join("\n");
}

const sql =
  "-- Shikwa\n" + toSql(shikwaBands, "shikwa") +
  "\n-- Jawab-e-Shikwa\n" + toSql(jawabBands, "jawab");

writeFileSync("V3__insert_stanzas.sql", sql, "utf8");
console.log(`Done: ${shikwaBands.length} Shikwa, ${jawabBands.length} Jawab`);