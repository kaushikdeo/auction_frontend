import ExcelJS from "exceljs";

const HEADER_ALIASES = {
  email: ["email", "player email", "e-mail"],
  name: ["full name", "name", "player name"],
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

export const parsePlayersExcel = async (file) => {
  const buffer = await file.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) {
    throw new Error("Workbook has no worksheets.");
  }
  const headerRow = sheet.getRow(1);
  const colMap = resolveColumnMap(headerRow);
  if (!colMap.email) {
    throw new Error("Missing required column: Email (or Player Email).");
  }

  const rows = [];
  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;
    const email = cellToString(row.getCell(colMap.email).value).toLowerCase();
    const name = colMap.name ? cellToString(row.getCell(colMap.name).value) : "";
    if (!email) return;
    rows.push({ rowNumber, email, name });
  });
  return rows;
};

export const downloadPlayersExcelTemplate = async () => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Players");
  sheet.columns = [
    { header: "Email", key: "email", width: 32 },
    { header: "Full Name", key: "name", width: 28 },
  ];
  sheet.addRow({ email: "player@example.com", name: "First Last" });
  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
};