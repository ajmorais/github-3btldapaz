export const normalizeLookupText = (value = '') =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();

export const normalizeMatricula = (val, { allowDev = true } = {}) => {
  const cleanVal = String(val || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

  if (allowDev && cleanVal === 'DEV') return cleanVal;

  const match = cleanVal.match(/^(\d+)([A-Z]?)$/);
  return match ? `${match[1]}${match[2] || ''}` : cleanVal;
};

export const formatMatricula = (val) => normalizeMatricula(val);

export const matriculasMatch = (a, b) => normalizeMatricula(a) === normalizeMatricula(b);