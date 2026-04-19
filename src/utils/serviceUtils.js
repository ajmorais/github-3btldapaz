import { parseDateAndTimeLocal, formatDateTimeBR, getNowFortaleza } from './dateUtils';
import { isServiceActive, isServiceActiveAt, getServiceDestinationLabel } from '../rules/serviceRules';

export const formatCurrencyBRLInput = (value) => {
  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  const number = parseInt(digits, 10) / 100;
  return number.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

export const formatAuditorIdentity = (pessoa = {}) => {
  const posto = (pessoa?.posto || '').trim();
  const matricula = (pessoa?.matricula || '').trim();
  const nome = (pessoa?.nome || pessoa?.name || '').trim();
  return [posto, matricula, nome].filter(Boolean).join(' - ');
};

export const getServiceAuditLines = (servico = {}) => {
  const linhas = [];
  if (Array.isArray(servico?.auditoriaHistorico)) {
    servico.auditoriaHistorico.forEach(linha => {
      const texto = String(linha || '').trim();
      if (texto) linhas.push(texto);
    });
  }
  if (servico?.equipeBaixada && servico?.motivoBaixa) {
    const linhaBaixa = `Equipe baixada por ${formatAuditorIdentity(servico.baixadaPor)}. Motivo: ${servico.motivoBaixa}.`;
    if (!linhas.includes(linhaBaixa)) linhas.unshift(linhaBaixa);
  }
  if (servico?.conflitoAudit) linhas.unshift(servico.conflitoAudit);
  return Array.from(new Set(linhas.filter(Boolean)));
};

export const getServiceRemanejamentoLines = (servico = {}) => {
  const linhas = [];
  if (Array.isArray(servico?.remanejamentosDetalhados)) {
    servico.remanejamentosDetalhados.forEach(rem => {
      if (rem?.matricula && rem?.funcaoAnterior && rem?.funcaoNova) {
        const linha = `PM (${rem.matricula}): ${rem.funcaoAnterior} → ${rem.funcaoNova} [${rem.tipoMudanca || 'REMANEJAMENTO'}]`;
        linhas.push(linha);
      }
    });
  }
  if (servico?.emProcedimento) {
    const hora = servico.horaEntradaProcedimento || '--:--';
    linhas.push(`Equipe em procedimento na delegacia desde ${hora}`);
  }
  return linhas.filter(Boolean);
};

export const isServiceHiddenFromActiveBoard = (servico = {}, latestByPm = new Map()) => {
  if (!servico || servico.equipeBaixada) return true;
  const equipe = Array.isArray(servico.equipe) ? servico.equipe.filter(pm => pm?.matricula) : [];
  if (equipe.length === 0) return true;
  return equipe.every(pm => latestByPm.get(pm.matricula) && latestByPm.get(pm.matricula) !== servico.id);
};

export const enrichActiveServicesWithAudit = (servicos = []) => {
  const ativos = [...(servicos || [])]
    .filter(isServiceActive)
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

  const latestByPm = new Map();
  ativos.forEach(servico => {
    (servico.equipe || []).forEach(pm => {
      if (!pm?.matricula) return;
      if (!latestByPm.has(pm.matricula)) latestByPm.set(pm.matricula, servico.id);
    });
  });

  return ativos
    .map(servico => {
      const auditoriaLinhas = [];
      (servico.equipe || []).forEach(pm => {
        if (!pm?.matricula) return;
        const destinoId = latestByPm.get(pm.matricula);
        if (destinoId && destinoId !== servico.id) {
          const destino = ativos.find(item => item.id === destinoId);
          auditoriaLinhas.push(`PM ${pm.posto} ${pm.nome || pm.matricula} (${pm.matricula}) remanejado para ${getServiceDestinationLabel(destino)}.`);
        }
      });
      getServiceAuditLines(servico).forEach(linha => auditoriaLinhas.unshift(linha));
      getServiceRemanejamentoLines(servico).forEach(linha => auditoriaLinhas.unshift(linha));

      const pmsAtuais = (servico.equipe || []).filter(pm => pm?.matricula && latestByPm.get(pm.matricula) === servico.id);
      const pmsRemanejados = (servico.equipe || []).filter(pm => pm?.matricula && latestByPm.get(pm.matricula) !== servico.id);

      return {
        ...servico,
        auditoriaLinhas: Array.from(new Set(auditoriaLinhas)).filter(Boolean),
        pmsAtuais,
        pmsRemanejados,
        ocultarEmEquipesAtivas: isServiceHiddenFromActiveBoard(servico, latestByPm)
      };
    })
    .filter(servico => !servico.ocultarEmEquipesAtivas);
};

export const calculateOccurrenceDuration = ({ dataOcorrencia, horaInicial, horaFinal } = {}) => {
  if (!dataOcorrencia || !horaInicial || !horaFinal) return { valid: false, message: 'Informe data, hora inicial e hora final.' };
  const start = parseDateAndTimeLocal(dataOcorrencia, horaInicial);
  const endBase = parseDateAndTimeLocal(dataOcorrencia, horaFinal);
  if (!start || !endBase) return { valid: false, message: 'Horário inválido.' };
  let end = new Date(endBase);
  if (end.getTime() <= start.getTime()) end.setDate(end.getDate() + 1);
  const totalMinutes = Math.round((end.getTime() - start.getTime()) / 60000);
  if (totalMinutes <= 0) return { valid: false, message: 'A duração da ocorrência deve ser positiva.' };
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return {
    valid: true,
    start,
    end,
    totalMinutes,
    totalHours: Number((totalMinutes / 60).toFixed(2)),
    hours,
    minutes,
    label: `${hours}h${String(minutes).padStart(2, '0')}min`,
    endDateLabel: formatDateTimeBR(end)
  };
};

export const buildServiceSnapshot = (servicos = [], referenceDate = getNowFortaleza()) => {
  const ativos = [...(servicos || [])]
    .filter(servico => isServiceActiveAt(servico, referenceDate))
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

  const latestByPm = new Map();
  ativos.forEach(servico => {
    (servico.equipe || []).forEach(pm => {
      if (!pm?.matricula) return;
      if (!latestByPm.has(pm.matricula)) latestByPm.set(pm.matricula, servico.id);
    });
  });

  return ativos
    .map(servico => {
      const auditoriaLinhas = [];
      (servico.equipe || []).forEach(pm => {
        if (!pm?.matricula) return;
        const destinoId = latestByPm.get(pm.matricula);
        if (destinoId && destinoId !== servico.id) {
          const destino = ativos.find(item => item.id === destinoId);
          auditoriaLinhas.push(`PM ${pm.posto} ${pm.nome || pm.matricula} (${pm.matricula}) remanejado para ${getServiceDestinationLabel(destino)}.`);
        }
      });
      getServiceAuditLines(servico).forEach(linha => auditoriaLinhas.unshift(linha));
      getServiceRemanejamentoLines(servico).forEach(linha => auditoriaLinhas.unshift(linha));

      const pmsAtuais = (servico.equipe || []).filter(pm => pm?.matricula && latestByPm.get(pm.matricula) === servico.id);
      const pmsRemanejados = (servico.equipe || []).filter(pm => pm?.matricula && latestByPm.get(pm.matricula) !== servico.id);

      return {
        ...servico,
        auditoriaLinhas: Array.from(new Set(auditoriaLinhas)).filter(Boolean),
        pmsAtuais,
        pmsRemanejados,
        ocultarEmEquipesAtivas: isServiceHiddenFromActiveBoard(servico, latestByPm),
      };
    })
    .filter(servico => !servico.ocultarEmEquipesAtivas);
};

export const buildCurrentFleetConnections = (servicos = []) => {
  const ativos = enrichActiveServicesWithAudit(servicos || []);
  const connectedIds = new Map();
  ativos.forEach(servico => {
    if (servico?.modalidade === 'MOTOPATRULHAMENTO') {
      Object.values(servico?.motosEquipe || {}).forEach(moto => {
        if (moto?.vtrId) connectedIds.set(moto.vtrId, servico);
      });
    } else if (servico?.vtrId) {
      connectedIds.set(servico.vtrId, servico);
    }
  });
  return connectedIds;
};

export const getOccurrenceDefaultTeam = (tipoPoliciamento, userData = {}) => {
  const base = [
    { id: 1, funcao: 'COMANDANTE', matricula: userData?.matricula || '', nome: userData?.name || '', nomeCompleto: userData?.nomeCompleto || '', posto: userData?.posto || '' },
  ];
  if (tipoPoliciamento === 'POSTO FIXO' || tipoPoliciamento === 'A PÉ') {
    return [
      ...base,
      { id: 2, funcao: 'PATRULHEIRO 02', matricula: '', nome: '', nomeCompleto: '', posto: '' },
      { id: 3, funcao: 'PATRULHEIRO 03', matricula: '', nome: '', nomeCompleto: '', posto: '' },
      { id: 4, funcao: 'PATRULHEIRO 04', matricula: '', nome: '', nomeCompleto: '', posto: '' }
    ];
  }
  return [
    ...base,
    { id: 2, funcao: 'MOTORISTA', matricula: '', nome: '', nomeCompleto: '', posto: '' },
    { id: 3, funcao: 'PATRULHEIRO 03', matricula: '', nome: '', nomeCompleto: '', posto: '' },
    { id: 4, funcao: 'PATRULHEIRO 04', matricula: '', nome: '', nomeCompleto: '', posto: '' }
  ];
};
