export function csvCell(value){
  let text=String(value??'');
  if(/^[=+\-@]/.test(text))text=`'${text}`;
  return `"${text.replaceAll('"','""')}"`;
}
export function toCsv(rows,columns){
  return [columns.map(([,label])=>csvCell(label)).join(','),...rows.map(row=>columns.map(([key])=>csvCell(row[key])).join(','))].join('\r\n');
}
