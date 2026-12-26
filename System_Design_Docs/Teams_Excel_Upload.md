# Teams Excel Upload

## Purpose
Auctioneers can bulk-create teams on the New Auction Teams step by uploading an `.xlsx` file. Manual team entry remains available.

## Location
- UI: `src/components/Auctions/NewAuction.js` (Teams step)
- Parser: `src/utils/parseTeamsExcel.js`
- Styles: `src/components/Auctions/newAuction.scss`

## Spreadsheet Contract
First worksheet, header row required.

| Column | Required | Accepted headers |
| :--- | :--- | :--- |
| Team Name | Yes | Team Name, TeamName, Name |
| Team Captain | Yes | Team Captain Email, Captain Email, Team Captain, Captain, Email |
| Team Description | No | Team Description, Description |
| Initial Wallet Balance | No | Initial Wallet Balance, Initial Wallet, Wallet Balance, Team Wallet |

Captain cell accepts:
- Email address (preferred)
- Exact full name (`firstName lastName`) when the match is unique

A downloadable template (`teams-template.xlsx`) is generated in the browser with ExcelJS.

## Resolution Flow
1. Parse `.xlsx` with ExcelJS (`workbook.xlsx.load`).
2. Skip empty rows.
3. Resolve captain:
   - Match auctioneer connections by email or unique full name.
   - Fall back to `searchUsers` GraphQL query with an exact email or unique full-name match.
4. Reject row when:
   - Team name or captain is missing
   - Team name already exists in the current list
   - Captain is not found or name match is ambiguous
   - Captain is already assigned to another team
   - Initial wallet is set but not a number &gt; 0
5. Append valid rows to the same `teams` state used by manual Add Team. Blank initial wallet uses the auction default from step 0.
6. Auction creation still sends `teamCaptain` as `userId`.

## Feedback
- Success toast: count of teams added
- Warning toast: first skipped-row reasons
- Error toast: invalid file, missing columns, or parse failure

## Out of Scope
- Creating users from the teams spreadsheet
- `.xls` / `.csv` parsing
- Backend persistence until Create Auction
