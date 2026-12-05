import { tunisToday } from "@/lib/tunis-time";

export async function exportData(
  format: "pdf" | "xlsx",
  title: string,
  headers: string[],
  rows: (string | number)[][],
) {
  if (format === "xlsx") {
    const XLSX = await import("xlsx");
    const sheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    sheet["!cols"] = headers.map(() => ({ wch: 24 }));
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, "Matbakh");
    XLSX.writeFile(book, `Matbakh-${title}.xlsx`);
    return;
  }
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(22);
  doc.text(`Matbakh | ${title}`, 14, 20);
  doc.setFontSize(9);
  doc.text(`${tunisToday()} | TND`, 14, 29);
  const width = 265 / headers.length;
  let y = 43;
  headers.forEach((h, i) => doc.text(h, 14 + i * width, y));
  y += 5;
  doc.line(14, y, 280, y);
  y += 9;
  rows.forEach((row) => {
    if (y > 185) {
      doc.addPage();
      y = 20;
    }
    row.forEach((cell, i) =>
      doc.text(doc.splitTextToSize(String(cell), width - 5), 14 + i * width, y),
    );
    y += 12;
  });
  doc.save(`Matbakh-${title}.pdf`);
}
