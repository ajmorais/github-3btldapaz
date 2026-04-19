import { getNowFortaleza, parseDateAndTimeLocal } from '../utils/dateUtils';
import { normalizeLookupText } from '../utils/stringUtils';
import { getServiceReferenceWindow } from './serviceRules';

export const getEventReferenceWindow = (evento = {}) => {
  const dataInicial = evento?.dataInicial || evento?.dataInicio;
  const dataFinal = evento?.dataFinal || evento?.dataFim || dataInicial;
  const horaInicial = evento?.horaInicial || '00:00';
  const horaFinal = evento?.horaFinal || '23:59';

  if (!dataInicial || !dataFinal) return null;

  const start = parseDateAndTimeLocal(dataInicial, horaInicial);
  const endBase = parseDateAndTimeLocal(dataFinal, horaFinal);

  if (!start || !endBase) return null;

  const end = new Date(endBase);
  if (end.getTime() <= start.getTime()) end.setDate(end.getDate() + 1);

  return { start, end };
};

export const getEventoAreaSelections = (evento = {}) =>
  Array.isArray(evento?.areasMarcadas) ? evento.areasMarcadas : [];

export const serviceMatchesEventArea = (servico = {}, evento = {}) => {
  const selections = getEventoAreaSelections(evento);
  if (selections.length === 0) return false;

  const serviceOpm = String(servico?.opm || '').trim();
  const serviceArea = String(servico?.areaSelecionada || '').trim();
  const serviceBairros = Array.isArray(servico?.bairrosSelecionados)
    ? servico.bairrosSelecionados.map((b) => String(b).trim().toUpperCase())
    : [];
  const serviceAreaText = normalizeLookupText(servico?.areaAtuacao || '');
  const isSupervisaoSobral =
    normalizeLookupText(servico?.modalidade || '') === 'SUPERVISAO';

  return selections.some((selection) => {
    const selectionOpm = String(selection?.opm || '').trim();
    const selectionArea = String(selection?.areaLabel || selection?.label || '').trim();
    const selectionBairros = Array.isArray(selection?.bairrosSelecionados)
      ? selection.bairrosSelecionados.map((b) => String(b).trim().toUpperCase())
      : [];

    if (isSupervisaoSobral) {
      return normalizeLookupText(evento?.municipio || '') === 'SOBRAL';
    }

    if (selectionOpm && serviceOpm && selectionOpm !== serviceOpm) return false;
    if (selectionArea && serviceArea && selectionArea !== serviceArea) return false;

    if (selectionBairros.length === 0) return true;

    if (serviceBairros.length > 0) {
      return selectionBairros.some((b) => serviceBairros.includes(b));
    }

    return selectionBairros.some((b) =>
      serviceAreaText.includes(normalizeLookupText(b))
    );
  });
};

export const getEventosAtivosParaServico = (
  eventos = [],
  servico = {},
  referenceDate = null
) => {
  const serviceWindow = getServiceReferenceWindow(servico);
  const reference = referenceDate ? new Date(referenceDate) : getNowFortaleza();

  return (eventos || []).filter((evento) => {
    const eventWindow = getEventReferenceWindow(evento);
    if (!eventWindow) return false;

    const overlapsService = serviceWindow
      ? eventWindow.start <= serviceWindow.end && eventWindow.end >= serviceWindow.start
      : reference >= eventWindow.start && reference <= eventWindow.end;

    if (!overlapsService) return false;
    if (reference < eventWindow.start || reference > eventWindow.end) return false;

    return serviceMatchesEventArea(servico, evento);
  });
};

export const buildMissionMessage = (evento = {}) =>
  `MISSÃO ATIVA NA ÁREA: Existe um evento registrado para hoje: ${evento?.nomeEvento || 'Evento sem nome'}. Horário: Das ${evento?.horaInicial || '--:--'}h às ${evento?.horaFinal || '--:--'}h. Local: ${evento?.endereco || 'Endereço não informado'}. Ação: Alinhe com o Supervisor ou Fiscal de Policiamento a realização de rondas prioritárias no perímetro.`;

export const isEventoAtivoAgora = (evento = {}, referenceDate = null) => {
  const window = getEventReferenceWindow(evento);
  const ref = referenceDate ? new Date(referenceDate) : getNowFortaleza();
  if (!window) return false;
  return ref >= window.start && ref <= window.end;
};

export const isEventoFuturo = (evento = {}, referenceDate = null) => {
  const window = getEventReferenceWindow(evento);
  const ref = referenceDate ? new Date(referenceDate) : getNowFortaleza();
  if (!window) return false;
  return ref < window.start;
};