import writeExcelFile from 'write-excel-file/node';

// Use the same field order and assignment labels as the host's private table.
export function participantRows({ fields = [], participants, status }, includePins = false) {
  const headers = ['Name', ...fields.map((field) => field.label)];
  if (includePins) headers.push('Their PIN', 'PIN for their gift');
  headers.push('Status');
  const rows = participants.map((person) => {
    const row = [person.name, ...fields.map((field) => person.answers?.[field.id] ?? '')];
    if (includePins) row.push(person.pin, person.giftPin ?? '');
    const assignment = person.assigned ? 'Assigned' : 'Not assigned';
    row.push(status === 'drawn' ? assignment : 'Waiting for shuffle');
    return row;
  });
  return [headers, ...rows];
}

function csvCell(value) {
  // Labels and answers are user-entered. Quote every cell and guard formula-like text.
  const text = String(value ?? '');
  const escaped = text.replaceAll('"', '""');
  const prefix = /^(?:[\t\r\n]|\s*[=+@\-＝＋＠－])/u.test(text) ? "'" : '';
  return '"' + prefix + escaped + '"';
}

export function participantCsv(rows) {
  return '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export function participantWorkbook(rows) {
  const headerStyle = { fontWeight: 'bold', color: '#FFFFFF', backgroundColor: '#563AB4' };
  const sheet = rows.map((row, index) => row.map((value) => ({
    // Text cells keep four-digit PINs and prevent spreadsheet formula interpretation.
    type: String, value, ...(index === 0 ? headerStyle : {}),
  })));
  const columns = rows[0].map((_, index) => ({
    width: Math.min(46, Math.max(15, ...rows.map((row) => row[index].length + 2))),
  }));
  return writeExcelFile(sheet, { sheet: 'Participants', columns, stickyRowsCount: 1 }).toBuffer();
}
