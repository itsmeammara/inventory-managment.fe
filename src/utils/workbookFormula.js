const parseDate = value => {
  if (!value) return null;
  const date = value instanceof Date ? new Date(value) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatWorkbookDate = value => {
  const date = parseDate(value);
  return date ? date.toLocaleDateString() : '';
};

const addMonths = (source, months) => {
  const date = new Date(source);
  const targetDay = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(targetDay, lastDay));
  return date;
};

export const calculateUsefulLifeEnd = (purchaseDate, itemType) => {
  const start = parseDate(purchaseDate);
  if (!start) return null;
  const normalizedType = String(itemType || '').toLowerCase();
  const usefulLifeMonths = normalizedType.includes('laptop') ? 60 : normalizedType.includes('desktop') ? 84 : null;
  return usefulLifeMonths ? addMonths(start, usefulLifeMonths) : null;
};

export const calculateYearsAsOfToday = (purchaseDate, today = new Date()) => {
  const start = parseDate(purchaseDate);
  const end = parseDate(today);
  if (!start || !end || start > end) return '';

  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  if (end.getDate() < start.getDate()) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return `${years} Years ${months} Months`;
};

export const workbookValue = (row, sourceHeader) => {
  const data = row?.data || row || {};
  const normalizedHeader = sourceHeader.replace(/\s+/g, ' ').trim().toLowerCase();
  const actualHeader = Object.keys(data).find(header => {
    const candidate = header.replace(/\s+/g, ' ').trim().toLowerCase();
    return candidate === normalizedHeader || candidate.startsWith(`${normalizedHeader}.`) || candidate.startsWith(`${normalizedHeader} `);
  });
  return actualHeader ? data[actualHeader] : '';
};