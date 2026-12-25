import ExcelJS from "exceljs";
import path from "path";
import { fileURLToPath } from "url";
import { MASTER_SHEET_HEADERS } from "./connectionsMasterHeaders.mjs";

const BUCKET = "APL2027-Captains";
const EMAIL_DOMAIN = "gmail.com";

const captains = [
  { name: "Dhanaraj Sawant", team: "Hurricanes" },
  { name: "Maahi Hathiyani", team: "Eagles" },
  { name: "Mayank Solanki", team: "Supernovas" },
  { name: "Harshit Pednekar", team: "Apex Warriors" },
  { name: "Swapnesh Pednekar", team: "Biryani Boys" },
  { name: "Shridhar Boddul", team: "Saksham Strikers" },
  { name: "Om Bagade", team: "The Unknowns" },
  { name: "Kaustubh Satam", team: "Champions" },
];

const slugFirst = (fullName) =>
  (fullName.trim().split(/\s+/)[0] || "").toLowerCase().replace(/[^a-z0-9]/g, "");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.join(__dirname, "../e2e/fixtures/apl2027-captains-master.xlsx");

const workbook = new ExcelJS.Workbook();
const sheet = workbook.addWorksheet("Master");

sheet.mergeCells("A1:Q1");
sheet.getCell("A1").value = `Import on Connections with target bucket "${BUCKET}" (create bucket first if needed).`;
sheet.getRow(2).values = MASTER_SHEET_HEADERS;
sheet.getRow(2).font = { bold: true };

captains.forEach((c, i) => {
  const email = `${slugFirst(c.name)}@${EMAIL_DOMAIN}`;
  sheet.addRow([
    c.name,
    email,
    `Captain · ${c.team}`,
    "Male",
    28,
    "Allrounder",
    "Right",
    "Right",
    "RightMedium",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
  ]);
});

sheet.columns = [
  { width: 22 },
  { width: 24 },
  { width: 28 },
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

await workbook.xlsx.writeFile(outPath);
console.log(`Wrote ${captains.length} captains → ${outPath}`);
console.log(`Import with target bucket: ${BUCKET}`);