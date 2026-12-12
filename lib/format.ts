/**
 * Memformat string desimal harga (mis. "115000.00") menjadi format Rupiah
 * tanpa konversi ke float agar terhindar dari galat presisi.
 */
export function formatRupiah(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return 'Rp 0';
  }

  const raw = String(value).trim();
  if (!/^-?\d+(\.\d+)?$/.test(raw)) {
    return 'Rp 0';
  }

  const negative = raw.startsWith('-');
  const unsigned = negative ? raw.slice(1) : raw;
  const [intPartRaw, decPartRaw = ''] = unsigned.split('.');
  const intNormalized = intPartRaw.replace(/^0+(?=\d)/, '') || '0';
  const intFormatted = intNormalized.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const decTrimmed = decPartRaw.replace(/0+$/, '');

  const formattedNumber = decTrimmed ? `${intFormatted},${decTrimmed}` : intFormatted;
  return `${negative ? '-' : ''}Rp ${formattedNumber}`;
}
