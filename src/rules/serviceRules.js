import { CIDADES_SERVICO } from '../constants/areas';
import { TURNO_DURATION_RULES } from '../constants/serviceConstants';
import {
  getDateInputValue,
  getNowFortaleza,
  parseDateAndTimeLocal,
  formatDateTimeBR,
  getTodayFortalezaStr,
} from '../utils/dateUtils';
import { normalizeLookupText } from '../utils/stringUtils';

export const calculateServiceSchedule = ({
  turno,
  horaInicial,
  horaFinal,
  dataBase = null,
} = {}) => {
  if (!turno || !horaInicial || !horaFinal) {
    return { valid: false, message: 'Informe turno, hora inicial e hora final.' };
  }

  const allowedDurations = TURNO_DURATION_RULES[turno] || [];
  if (allowedDurations.length === 0) {
    return { valid: false, message: 'Turno inválido.' };
  }

  const referenceDate = dataBase instanceof Date ? new Date(dataBase) : getNowFortaleza();
  const baseDateStr = getDateInputValue(referenceDate);
  const start = parseDateAndTimeLocal(baseDateStr, horaInicial);

  if (!start) return { valid: false, message: 'Hora inicial inválida.' };

  const [endHour, endMinute] = String(horaFinal).split(':').map(Number);
  if (![endHour, endMinute].every(Number.isFinite)) {
    return { valid: false, message: 'Hora final inválida.' };
  }

  const candidates = [];
  for (let dayOffset = 0; dayOffset <= 3; dayOffset += 1) {
    const endCandidate = new Date(start);
    endCandidate.setDate(endCandidate.getDate() + dayOffset);
    endCandidate.setHours(endHour, endMinute, 0, 0);

    const diffHours = (endCandidate.getTime() - start.getTime()) / 3600000;
    if (diffHours > 0) candidates.push({ end: endCandidate, diffHours });
  }

  const validCandidate = candidates.find((candidate) =>
    allowedDurations.includes(candidate.diffHours)
  );

  if (!validCandidate) {
    const allowedLabel = allowedDurations.join(', ');
    return {
      valid: false,
      message: `Horário inválido para o turno ${turno}. Durações aceitas: ${allowedLabel} hora(s).`,
    };
  }

  return {
    valid: true,
    durationHours: validCandidate.diffHours,
    start,
    end: validCandidate.end,
    endDateLabel: formatDateTimeBR(validCandidate.end),
  };
};

export const isServiceActive = (servico) => {
  if (!servico || servico.equipeBaixada || !servico.date) return false;
  const now = getNowFortaleza();

  if (servico.dataPrevistaTermino) {
    const endDate = new Date(servico.dataPrevistaTermino);
    return !Number.isNaN(endDate.getTime()) && now <= endDate;
  }

  if (!servico.horaFinal) return false;

  const checkDate = new Date(servico.date);
  const [hFim, mFim] = servico.horaFinal.split(':').map(Number);
  const [hIni, mIni] = (servico.horaInicial || '00:00').split(':').map(Number);

  const finalDate = new Date(checkDate);
  finalDate.setHours(hFim, mFim, 0, 0);

  if (hFim < hIni || (hFim === hIni && mFim <= mIni)) {
    finalDate.setDate(finalDate.getDate() + 1);
  }

  return now <= finalDate;
};

export const getServiceReferenceWindow = (servico = {}) => {
  const baseDate = servico?.date ? new Date(servico.date) : null;
  if (!baseDate || !servico?.horaInicial || !servico?.horaFinal) return null;

  const baseDay = getDateInputValue(baseDate);
  const start = parseDateAndTimeLocal(baseDay, servico.horaInicial);

  const schedule = calculateServiceSchedule({
    turno: servico?.turno,
    horaInicial: servico?.horaInicial,
    horaFinal: servico?.horaFinal,
    dataBase: baseDate,
  });

  const end = schedule.valid && schedule.end
    ? new Date(schedule.end)
    : (() => {
        const endBase = parseDateAndTimeLocal(baseDay, servico.horaFinal);
        if (!start || !endBase) return null;
        const endTmp = new Date(endBase);
        if (endTmp.getTime() <= start.getTime()) endTmp.setDate(endTmp.getDate() + 1);
        return endTmp;
      })();

  if (!start || !end) return null;
  return { start, end };
};

export const isServiceActiveAt = (servico = {}, referenceDate = getNowFortaleza()) => {
  if (!servico || !referenceDate) return false;

  const window = getServiceReferenceWindow(servico);
  if (!window) return false;

  const ref = new Date(referenceDate);
  if (ref < window.start || ref > window.end) return false;

  if (servico?.equipeBaixada) {
    const baixaDate = servico?.dataBaixa ? new Date(servico.dataBaixa) : null;
    if (baixaDate && baixaDate <= ref) return false;
  }

  return true;
};

export const getServiceDurationHours = (servico = {}) => {
  if (Number.isFinite(Number(servico?.duracaoHorasServico))) {
    return Number(servico.duracaoHorasServico);
  }

  const startBase = servico?.date ? new Date(servico.date) : getNowFortaleza();
  const schedule = calculateServiceSchedule({
    turno: servico?.turno,
    horaInicial: servico?.horaInicial,
    horaFinal: servico?.horaFinal,
    dataBase: startBase,
  });

  if (schedule.valid && Number.isFinite(schedule.durationHours)) {
    return Number(schedule.durationHours);
  }

  if (servico?.horaInicial && servico?.horaFinal) {
    const baseDate = servico?.date
      ? getDateInputValue(new Date(servico.date))
      : getTodayFortalezaStr();

    const start = parseDateAndTimeLocal(baseDate, servico.horaInicial);
    const endBase = parseDateAndTimeLocal(baseDate, servico.horaFinal);

    if (start && endBase) {
      const end = new Date(endBase);
      if (end <= start) end.setDate(end.getDate() + 1);
      const diff = (end - start) / 3600000;
      if (diff > 0) return Number(diff.toFixed(2));
    }
  }

  return 0;
};

export const getServicePmCount = (servico = {}) =>
  Array.isArray(servico?.pmsAtuais)
    ? servico.pmsAtuais.length
    : Array.isArray(servico?.equipe)
      ? servico.equipe.filter((pm) => pm?.matricula || pm?.nome).length
      : 0;

export const inferMunicipioServico = (servico = {}) => {
  const pool = normalizeLookupText(
    [
      servico?.municipio,
      servico?.cidade,
      servico?.areaAtuacao,
      servico?.opm,
      servico?.opmOutra,
    ]
      .filter(Boolean)
      .join(' ')
  );

  if (!pool) return 'N/I';
  if (
    pool.includes('1CIA DO 3BPM') ||
    pool.includes('4CIA DO 3BPM') ||
    pool.includes('SOBRAL')
  ) {
    return 'SOBRAL';
  }

  for (const cidade of CIDADES_SERVICO.filter((c) => c !== 'OUTRA')) {
    if (pool.includes(normalizeLookupText(cidade))) return cidade;
  }

  return 'N/I';
};

export const inferOpmServico = (servico = {}) => {
  return String(servico?.opm || servico?.opmOutra || '').trim().toUpperCase();
};

export const getServiceDisplayLabel = (servico = {}) => {
  if (servico?.modalidade === 'MOTOPATRULHAMENTO' && servico?.motosEquipe) {
    const prefixes = Object.values(servico.motosEquipe)
      .map((m) => m?.prefixo)
      .filter(Boolean);

    if (prefixes.length > 0) return prefixes.join(' / ');
  }

  return servico?.prefixo || servico?.modalidade || 'OUTRO SERVIÇO';
};

export const getServiceDestinationLabel = (servico = {}) => {
  const base = getServiceDisplayLabel(servico);
  const area = (servico?.areaAtuacao || '').trim();
  return area ? `${base} + ${area}` : base;
};

export const getServiceDefaultTeam = (modalidade, userData = {}) => {
  const baseCommander = {
    id: 1,
    funcao: 'CMDE DA EQUIPE',
    matricula: userData?.matricula || '',
    nome: userData?.name || '',
    nomeCompleto: userData?.nomeCompleto || '',
    posto: userData?.posto || '',
    telefone: userData?.telefone || '',
  };

  if (modalidade === 'POSTO FIXO' || modalidade === 'A PÉ') return [baseCommander];

  return [
    baseCommander,
    {
      id: 2,
      funcao: 'MOTORISTA',
      matricula: '',
      nome: '',
      nomeCompleto: '',
      posto: '',
      telefone: '',
    },
  ];
};

// Regra 1: Construir mapa de viaturas/motos conectadas a serviços ativos
// Retorna um objeto com chave=id do veículo e valor=id do serviço que está usando
export const buildCurrentFleetConnections = (servicos = []) => {
  const connections = {};

  (servicos || []).filter(isServiceActive).forEach(serv => {
    // VIATURA normal (POG, FORÇA TÁTICA, MOTOCICLETA única, etc)
    if (serv.vtrId) {
      connections[serv.vtrId] = serv.id;
    }

    // MOTOPATRULHAMENTO - rastrear cada moto individual da equipe
    if (serv.modalidade === 'MOTOPATRULHAMENTO' && serv.motosEquipe && typeof serv.motosEquipe === 'object') {
      Object.entries(serv.motosEquipe).forEach(([membroId, moto]) => {
        if (moto?.vtrId) {
          connections[moto.vtrId] = serv.id;
        }
      });
    }

    // VIATURA(REFORÇO) - prefixo manual (não é vtrId, usar chave especial)
    if (serv.modalidade === 'VIATURA(REFORÇO)' && serv.prefixo) {
      connections[`reforco_${serv.prefixo.toUpperCase()}`] = serv.id;
    }
  });

  return connections;
};

// Helper: Retorna um Set de IDs de viaturas conectadas
export const getConnectedFleets = (servicos = []) => {
  const connections = buildCurrentFleetConnections(servicos);
  return new Set(Object.keys(connections));
};

// VALIDAÇÃO: Verificar se viatura já está em uso por outro serviço ativo
export const checkVehicleConflict = (formData = {}, servicos = []) => {
  const servicosAtivos = (servicos || []).filter(isServiceActive);
  const fleetConnections = buildCurrentFleetConnections(servicosAtivos);

  if (!formData.modalidade) return null;

  // VIATURA normal
  if (formData.modalidade.includes('VIATURA') && !formData.modalidade.includes('REFORÇO')) {
    if (formData.vtrId && fleetConnections[formData.vtrId]) {
      const servicoConflitante = servicosAtivos.find(s => s.id === fleetConnections[formData.vtrId]);
      return {
        tipo: 'viatura',
        conflito: true,
        vtrId: formData.vtrId,
        servicoAnterior: servicoConflitante
      };
    }
  }

  // MOTOPATRULHAMENTO
  if (formData.modalidade === 'MOTOPATRULHAMENTO' && formData.motosEquipe && typeof formData.motosEquipe === 'object') {
    const motosEmUso = [];
    Object.entries(formData.motosEquipe).forEach(([membroId, moto]) => {
      if (moto?.vtrId && fleetConnections[moto.vtrId]) {
        const servicoAnterior = servicosAtivos.find(s => s.id === fleetConnections[moto.vtrId]);
        motosEmUso.push({
          membroId,
          vtrId: moto.vtrId,
          prefixo: moto.prefixo,
          servicoAnterior
        });
      }
    });
    if (motosEmUso.length > 0) {
      return {
        tipo: 'motopatrulhamento',
        conflito: true,
        motosEmUso
      };
    }
  }

  // VIATURA(REFORÇO)
  if (formData.modalidade === 'VIATURA(REFORÇO)') {
    const prefixoReforco = `reforco_${(formData.prefixoManualReforco || '').toUpperCase()}`;
    if (fleetConnections[prefixoReforco]) {
      const servicoConflitante = servicosAtivos.find(s => s.id === fleetConnections[prefixoReforco]);
      return {
        tipo: 'reforco',
        conflito: true,
        prefixo: formData.prefixoManualReforco,
        servicoAnterior: servicoConflitante
      };
    }
  }

  return null;
};

// VALIDAÇÃO: Verificar matrículas duplicadas na equipe
export const validateDuplicateMatriculas = (equipe = []) => {
  const matriculas = equipe
    .map(m => m?.matricula)
    .filter(m => m && m !== '');

  const duplicadas = matriculas.filter((m, idx) => matriculas.indexOf(m) !== idx);

  if (duplicadas.length > 0) {
    return {
      valid: false,
      duplicadas: [...new Set(duplicadas)],
      message: `Matrículas duplicadas encontradas: ${[...new Set(duplicadas)].join(', ')}`
    };
  }

  return { valid: true };
};

// VALIDAÇÃO: Verificar se prefixo ou placa já existem na frota
export const checkPrefixoPlacaEmFrota = (prefixo = '', placa = '', viaturas = []) => {
  if (!prefixo && !placa) return { valid: true };

  const frota = viaturas || [];
  const prefixoNormalizado = (prefixo || '').trim().toUpperCase();
  const placaNormalizada = (placa || '').trim().toUpperCase();

  // Verificar prefixo
  if (prefixoNormalizado) {
    const viaturaComPrefixo = frota.find(v =>
      (v?.prefixo || '').toUpperCase() === prefixoNormalizado
    );
    if (viaturaComPrefixo) {
      return {
        valid: false,
        tipo: 'prefixo',
        veiculoExistente: viaturaComPrefixo.prefixo,
        message: `Prefixo "${prefixoNormalizado}" já existe na frota do batalhão. Escolha uma modalidade válida.`
      };
    }
  }

  // Verificar placa
  if (placaNormalizada) {
    const viaturaComPlaca = frota.find(v =>
      (v?.placa || '').toUpperCase() === placaNormalizada
    );
    if (viaturaComPlaca) {
      return {
        valid: false,
        tipo: 'placa',
        veiculoExistente: viaturaComPlaca.prefixo,
        message: `Placa "${placaNormalizada}" já existe na frota do batalhão (${viaturaComPlaca.prefixo}). Escolha uma modalidade válida.`
      };
    }
  }

  return { valid: true };
};