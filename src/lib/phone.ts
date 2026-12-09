export function formatPhone(raw: string): string {
  const d = raw.replace(/\D/g, '');
  const groups = (n: string) =>
    `${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6, 8)} ${n.slice(8, 10)}`;
  if (d.length === 12 && d.startsWith('90')) return `+90 ${groups(d.slice(2))}`;
  if (d.length === 11 && d.startsWith('0')) return `0${groups(d.slice(1))}`;
  if (d.length === 10 && d.startsWith('5')) return `0${groups(d)}`;
  return raw.trim();
}
