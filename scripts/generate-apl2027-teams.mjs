import ExcelJS from "exceljs";
import path from "path";
import { fileURLToPath } from "url";

const EMAIL_DOMAIN = "gmail.com";

const teams = [
  { teamName: "Hurricanes", captain: "Dhanaraj Sawant" },
  { teamName: "Eagles", captain: "Maahi Hathiyani" },
  { teamName: "Supernovas", captain: "Mayank Solanki" },
  { teamName: "Apex Warriors", captain: "Harshit Pednekar" },
  { teamName: "Biryani Boys", captain: "Swapnesh Pednekar" },
  { teamName: "Saksham Strikers", captain: "Shridhar Boddul" },
  { teamName: "The Unknowns", captain: "Om Bagade" },
  { teamName: "Champions", captain: "Kaustubh Satam" },
];

const slugFirst = (fullName) => {
  const first = (fullName || "").trim().split(/\s+/)[0] || "";
  return first.toLowerCase().replace(/[^a-z0-9]/g, "");
};

const captainEmail = (fullName) => `${slugFirst(fullName)}@${EMAIL_DOMAIN}`;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.join(__dirname, "../e2e/fixtures/apl2027-teams.xlsx");

const workbook = new ExcelJS.Workbook();
workbook.creator = "Fantasy Hammer";
const sheet = workbook.addWorksheet("Teams");

sheet.getRow(1).values = ["Team Name", "Team Captain Email", "Team Description"];
sheet.getRow(1).font = { bold: true };

for (const t of teams) {
  sheet.addRow([
    t.teamName,
    captainEmail(t.captain),
    `APL 2027 · ${t.captain}`,
  ]);
}

const notes = workbook.addWorksheet("Notes");
notes.addRow(["Captains must already be users (register / Connections) so Team Captain Email resolves on upload."]);
notes.addRow(["Emails use firstname@gmail.com from captain name."]);

sheet.columns = [
  { width: 22 },
  { width: 28 },
  { width: 44 },
];

await workbook.xlsx.writeFile(outPath);
console.log(`Wrote ${teams.length} teams → ${outPath}`);
teams.forEach((t) => console.log(`  ${t.teamName} → ${captainEmail(t.captain)} (${t.captain})`));