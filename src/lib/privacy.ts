export function maskName(full: string): string {
  return full
    .split(', ')
    .map((person) =>
      person
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => `${w.charAt(0).toLocaleUpperCase('tr-TR')}***`)
        .join(' '),
    )
    .join(', ');
}
