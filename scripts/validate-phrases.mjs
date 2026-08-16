import fs from "node:fs";

const phrases = JSON.parse(fs.readFileSync("src/data/phrases.json", "utf8"));
const requiredFields = ["id", "category", "en", "ja", "kana", "romaji", "register"];
const ids = new Set();
const errors = [];

if (!Array.isArray(phrases)) {
  errors.push("phrases.json must contain an array");
} else {
  phrases.forEach((phrase, index) => {
    requiredFields.forEach((field) => {
      if (typeof phrase[field] !== "string" || phrase[field].trim() === "") {
        errors.push(`Phrase ${index + 1} is missing non-empty ${field}`);
      }
    });

    if (typeof phrase.id === "string") {
      if (ids.has(phrase.id)) {
        errors.push(`Duplicate phrase id: ${phrase.id}`);
      }
      ids.add(phrase.id);
    }

    if (phrase.en === "I am Lance" || phrase.ja === "ランスです") {
      errors.push("The removed phrase \"I am Lance\" is still present");
    }
  });
}

if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log(`Validated ${phrases.length} phrases.`);
