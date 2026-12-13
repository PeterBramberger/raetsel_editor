/** Bietet Daten als Datei zum Herunterladen an. */
export function download(data: Blob, fileName: string): void {
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // Erst später freigeben, manche Browser lesen die Adresse verzögert.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
