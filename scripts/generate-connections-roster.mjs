import ExcelJS from "exceljs";
import path from "path";
import { fileURLToPath } from "url";
import { MASTER_SHEET_HEADERS } from "./connectionsMasterHeaders.mjs";

const names = [
  "Sanil Surve",
  "Jayesh Surve",
  "Ramit S",
  "Ashish Padwal",
  "Dhaval Gada",
  "Sachin Shenvi",
  "Sandeep Mainkar",
  "Shaurya Prakash",
  "Pratik Varshney",
  "Ninad Samant",
  "Abhijeet S",
  "Avinash G",
  "Sahil G",
  "Tushar",
  "Shailesh",
  "Vishal Delwadia",
  "Sunil Jadhav",
  "Sandeep Modi",
  "Krutarth Gupta",
  "Nishant Vichare",
  "Bhumit Shinde",
  "Dhiraj Vichare",
  "Abhik De",
  "Neeraj Murgai",
  "Rohan Narvekar",
  "Vicky Delwadia",
  "Susmeet Rewaskar",
  "Vedant Kansara",
  "Kunal Kudtarkar",
  "Siddharth Joshi",
  "Sanjay Pawar",
  "Ved Thite",
  "Viren Patel",
  "Kiran Patel",
  "Vinayak Kamble",
  "Vikas Dalvi",
  "Nishit Nair",
  "Kunal Mahabadi",
  "Tejas Chavan",
  "Hridik Patole",
  "Swayam S",
  "Parag P",
  "Prem Pednekar",
  "Eshan C",
  "Karan Bane",
  "Rohan Nair",
  "Anand S",
  "Aarav S",
  "Ujjal B",
  "Siddharth Shah",
  "Rahul Mane",
  "Ishaan Solanki",
  "Aarush Deokar",
  "Nehal Dalvi",
  "Anand P",
  "Pratik Dhotre",
];

const EMAIL_DOMAIN = "gmail.com";
const SINGLE_NAME_LAST = { Tushar: "Patil", Shailesh: "Kulkarni" };
const PLAYER_TYPES = ["Batter", "Bowler", "Allrounder"];

const slugPart = (s) =>
  (s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const firstNameEmailCounts = new Map();

export function emailFromFullName(fullName) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "";
  const first = slugPart(parts[0]);
  if (!first) return "";
  const n = (firstNameEmailCounts.get(first) ?? 0) + 1;
  firstNameEmailCounts.set(first, n);
  const local = n === 1 ? first : `${first}${n}`;
  return `${local}@${EMAIL_DOMAIN}`;
}

export function normalizeFullName(fullName) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return parts.join(" ");
  const first = parts[0];
  const last = SINGLE_NAME_LAST[first] || "Player";
  return `${first} ${last}`;
}

function defaultPlayerFields(index) {
  const playerType = PLAYER_TYPES[index % PLAYER_TYPES.length];
  const isBatter = playerType === "Batter";
  return {
    gender: "Male",
    age: 22 + (index % 14),
    playerType,
    battingHand: "Right",
    bowlingHand: isBatter ? "None" : "Right",
    bowlingStyle: isBatter ? "None" : "RightMedium",
  };
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.join(__dirname, "../e2e/fixtures/connections-roster-56.xlsx");

const workbook = new ExcelJS.Workbook();
workbook.creator = "Fantasy Hammer";
const worksheet = workbook.addWorksheet("Master");

worksheet.mergeCells("A1:Q1");
worksheet.getCell("A1").value =
  "Ready for Connections import. Stats columns K–M and O–Q left blank. Emails: firstname@gmail.com (numeric suffix if duplicate first name).";
worksheet.getCell("A1").alignment = { wrapText: true };

const headerRow = worksheet.getRow(2);
MASTER_SHEET_HEADERS.forEach((label, i) => {
  const cell = headerRow.getCell(i + 1);
  cell.value = label;
  cell.font = { bold: true };
});

firstNameEmailCounts.clear();
const rows = names.map((rawName, index) => {
  const fullName = normalizeFullName(rawName);
  const email = emailFromFullName(rawName);
  const p = defaultPlayerFields(index);
  return [
    fullName,
    email,
    "",
    p.gender,
    p.age,
    p.playerType,
    p.battingHand,
    p.bowlingHand,
    p.bowlingStyle,
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
  ];
});

const emails = rows.map((r) => r[1]);
const dupes = emails.filter((e, i) => emails.indexOf(e) !== i);
if (dupes.length) {
  console.error("Duplicate emails:", [...new Set(dupes)]);
  process.exit(1);
}

for (const row of rows) {
  worksheet.addRow(row);
}

worksheet.columns = [
  { width: 22 },
  { width: 24 },
  { width: 14 },
  { width: 12 },
  { width: 8 },
  { width: 14 },
  { width: 14 },
  { width: 14 },
  { width: 16 },
  { width: 22 },
  { width: 12 },
  { width: 10 },
  { width: 12 },
  { width: 22 },
  { width: 8 },
  { width: 10 },
  { width: 10 },
];

const rules = workbook.addWorksheet("Field rules");
rules.addRow(["Column", "Required", "Allowed values"]);
rules.getRow(1).font = { bold: true };
rules.addRow(["Full Name", "Yes", "First and last name separated by a space"]);
rules.addRow(["Email", "Yes", "Unique per player"]);
rules.addRow(["Player Type", "Yes", "Allrounder, Batter, Batsman, Bowler, None"]);
rules.addRow(["Batting / Bowling Hand", "Yes", "Left, Right, None"]);
rules.addRow(["Bowling Style", "Yes", "RightMedium, LeftMedium, RightFast, LeftFast, None"]);
rules.addRow(["K–M, O–Q", "No", "Batting/bowling stats optional for import"]);

await workbook.xlsx.writeFile(outPath);

const verify = new ExcelJS.Workbook();
await verify.xlsx.readFile(outPath);
const master = verify.getWorksheet("Master");
const jHeader = master.getRow(2).getCell(10).value;
const nHeader = master.getRow(2).getCell(14).value;
let ok = true;
const issues = [];

if (!jHeader || !String(jHeader).trim()) {
  ok = false;
  issues.push("Column J header is blank");
}
if (!nHeader || !String(nHeader).trim()) {
  ok = false;
  issues.push("Column N header is blank");
}

for (let r = 3; r < 3 + names.length; r++) {
  const row = master.getRow(r);
  const name = row.getCell(1).value;
  const email = row.getCell(2).value;
  const gender = row.getCell(4).value;
  const age = row.getCell(5).value;
  const playerType = row.getCell(6).value;
  const battingHand = row.getCell(7).value;
  const bowlingHand = row.getCell(8).value;
  const bowlingStyle = row.getCell(9).value;
  const statCols = [11, 12, 13, 15, 16, 17];
  if (!name || !email || !gender || age === "" || !playerType) {
    ok = false;
    issues.push(`Row ${r}: missing required field`);
  }
  if (!battingHand || !bowlingHand || !bowlingStyle) {
    ok = false;
    issues.push(`Row ${r}: missing hand/style`);
  }
  for (const c of statCols) {
    const v = row.getCell(c).value;
    if (v !== null && v !== undefined && v !== "") {
      ok = false;
      issues.push(`Row ${r}: col ${c} should be empty, got ${v}`);
    }
  }
  if (!String(name).includes(" ")) {
    ok = false;
    issues.push(`Row ${r}: full name needs two parts`);
  }
}

console.log(`Wrote ${names.length} rows → ${outPath}`);
console.log(`Verify: J="${jHeader}", N="${nHeader}"`);
if (ok) {
  console.log("Verify: OK — required fields set, stats columns empty.");
} else {
  console.error("Verify: FAILED\n" + issues.join("\n"));
  process.exit(1);
}