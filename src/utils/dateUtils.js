import { FORTALEZA_TIMEZONE } from '../constants/appConstants';

export const getNowFortaleza = () => {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: FORTALEZA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(now);

  const get = (type) => parts.find(p => p.type === type)?.value;

  return new Date(
    Number(get('year')),
    Number(get('month')) - 1,
    Number(get('day')),
    Number(get('hour')),
    Number(get('minute')),
    Number(get('second')),
    0
  );
};

export const getTodayFortalezaStr = () => {
  const d = getNowFortaleza();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const getCurrentTimeFortalezaStr = () => {
  const d = getNowFortaleza();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export const getDateInputValue = (dateValue = getNowFortaleza()) => {
  if (!(dateValue instanceof Date) || Number.isNaN(dateValue.getTime())) {
    return getTodayFortalezaStr();
  }

  return `${dateValue.getFullYear()}-${String(dateValue.getMonth() + 1).padStart(2, '0')}-${String(dateValue.getDate()).padStart(2, '0')}`;
};

export const getSystemTimestampISO = () => getNowFortaleza().toISOString();

export const parseDateAndTimeLocal = (dateInput, timeInput) => {
  if (!dateInput || !timeInput) return null;

  const [year, month, day] = String(dateInput).split('-').map(Number);
  const [hour, minute] = String(timeInput).split(':').map(Number);

  if (![year, month, day, hour, minute].every(Number.isFinite)) return null;

  return new Date(year, month - 1, day, hour, minute, 0, 0);
};

export const formatDateTimeBR = (dateValue) => {
  if (!(dateValue instanceof Date) || Number.isNaN(dateValue.getTime())) return '';

  return dateValue.toLocaleString('pt-BR', {
    timeZone: FORTALEZA_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};