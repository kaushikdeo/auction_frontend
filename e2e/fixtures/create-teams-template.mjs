import ExcelJS from 'exceljs';
import { writeFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const dir = dirname(fileURLToPath(import.meta.url));
mkdirSync(dir, { recursive: true });
const out = join(dir, 'teams-audit.xlsx');

const wb = new ExcelJS.Workbook();
const ws = wb.addWorksheet('Teams');
ws.columns = [
  { header: 'Team Name', key: 'teamName', width: 24 },
  { header: 'Team Captain Email', key: 'captainEmail', width: 32 },
  { header: 'Team Description', key: 'teamDescription', width: 36 },
];
ws.addRow({
  teamName: 'Audit Strikers',
  captainEmail: '1fh@gmail.com',
  teamDescription: 'Excel team A',
});
ws.addRow({
  teamName: 'Audit Warriors',
  captainEmail: '2fh@gmail.com',
  teamDescription: 'Excel team B',
});
const buf = await wb.xlsx.writeBuffer();
writeFileSync(out, Buffer.from(buf));
console.log('wrote', out);