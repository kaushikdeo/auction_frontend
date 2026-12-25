import ExcelJS from "exceljs";

const SHEET_NAME = "Master";

const MASTER_SHEET_HEADERS = [
  "Full Name",
  "Email",
  "Notes",
  "Gender",
  "Age",
  "Player Type",
  "Batting Hand",
  "Bowling Hand",
  "Bowling Style",
  "Batting stats (optional)",
  "Bat Innings",
  "Bat Runs",
  "Strike Rate",
  "Bowling stats (optional)",
  "Overs",
  "Wickets",
  "Economy",
];

export async function downloadConnectionsMasterTemplate() {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Fantasy Hammer";
  const worksheet = workbook.addWorksheet(SHEET_NAME);

  worksheet.mergeCells("A1:Q1");
  worksheet.getCell("A1").value =
    "Connections import — row 1–2 are headers; data from row 3. New emails create accounts; existing emails add to your pool and target bucket.";
  worksheet.getCell("A1").alignment = { wrapText: true, vertical: "middle" };

  const headerRow = worksheet.getRow(2);
  MASTER_SHEET_HEADERS.forEach((label, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = label;
    cell.font = { bold: true };
  });

  worksheet.addRow([
    "Priya Sharma",
    "priya@example.com",
    "",
    "Female",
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

  worksheet.columns = [
    { width: 22 },
    { width: 28 },
    { width: 12 },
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

  const notes = workbook.addWorksheet("Field rules");
  notes.addRow(["Column", "Required", "Allowed values"]);
  notes.getRow(1).font = { bold: true };
  notes.addRow(["Full Name", "Yes", "First and last name separated by a space"]);
  notes.addRow(["Email", "Yes", "Valid email; lowercased on import"]);
  notes.addRow(["Player Type", "Yes", "Allrounder, Batter, Batsman, Bowler, None"]);
  notes.addRow(["Batting / Bowling Hand", "Yes", "Left, Right, None"]);
  notes.addRow([
    "Bowling Style",
    "Yes",
    "RightMedium, LeftMedium, RightFast, LeftFast, None",
  ]);
  notes.columns = [{ width: 22 }, { width: 12 }, { width: 48 }];

  return workbook.xlsx.writeBuffer();
}