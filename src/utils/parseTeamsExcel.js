import ExcelJS from "exceljs";

const HEADER_ALIASES = {
  teamName: ["team name", "teamname", "name"],
  captain: [
    "team captain email",
    "captain email",
    "team captain",
    "captain",
    "email",
  ],
  teamDescription: ["team description", "description"],
  initialWalletBalance: [
    "initial wallet balance",
    "initial wallet",
    "wallet balance",
    "team wallet",
  ],
};

const cellToString = (value) => {
  if (value == null) return "";
  if (typeof value === "string" || typeof value === "number") {
    return String(value).trim();
  }
  if (typeof value === "object") {
    if (Array.isArray(value.richText)) {
      return value.richText.map((part) => part.text || "").join("").trim();
    }
    if (value.text != null) return String(value.text).trim();
    if (value.result != null) return String(value.result).trim();
    if (value.hyperlink && value.text) return String(value.text).trim();
  }
  return String(value).trim();
};

const normalizeHeader = (value) =>
  cellToString(value).toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");

const resolveColumnMap = (headerRow) => {
  const map = {};
  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    const header = normalizeHeader(cell.value);
    Object.entries(HEADER_ALIASES).forEach(([field, aliases]) => {
      if (!map[field] && aliases.includes(header)) {
        map[field] = colNumber;
      }
    });
  });
  return map;
};

export const parseTeamsExcel = async (file) => {
  const buffer = await file.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);

  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    throw new Error("The Excel file has no worksheet.");
  }

  const headerRow = worksheet.getRow(1);
  const columns = resolveColumnMap(headerRow);

  if (!columns.teamName || !columns.captain) {
    throw new Error(
      "Missing required columns. Use Team Name and Team Captain Email."
    );
  }

  const rows = [];
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;

    const teamName = cellToString(row.getCell(columns.teamName).value);
    const captain = cellToString(row.getCell(columns.captain).value);
    const teamDescription = columns.teamDescription
      ? cellToString(row.getCell(columns.teamDescription).value)
      : "";
    const initialWalletRaw = columns.initialWalletBalance
      ? cellToString(row.getCell(columns.initialWalletBalance).value)
      : "";

    if (!teamName && !captain && !teamDescription && !initialWalletRaw) return;

    rows.push({
      rowNumber,
      teamName,
      captain,
      teamDescription,
      initialWalletBalance: initialWalletRaw,
    });
  });

  if (!rows.length) {
    throw new Error("No team rows found in the Excel file.");
  }

  return rows;
};

export const downloadTeamsExcelTemplate = async () => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Fantasy Hammer";
  const worksheet = workbook.addWorksheet("Teams");

  worksheet.columns = [
    { header: "Team Name", key: "teamName", width: 24 },
    { header: "Team Captain Email", key: "captainEmail", width: 32 },
    { header: "Team Description", key: "teamDescription", width: 36 },
    {
      header: "Initial Wallet Balance",
      key: "initialWalletBalance",
      width: 28,
    },
  ];

  worksheet.getRow(1).font = { bold: true };
  worksheet.addRow({
    teamName: "Team 1",
    captainEmail: "captain@example.com",
    teamDescription: "Optional description",
    initialWalletBalance: "",
  });

  return workbook.xlsx.writeBuffer();
};
