import { getServiceDurationHours } from './serviceRules';
import { normalizeMatricula } from '../utils/stringUtils';

export const getServiceTimeWindow = (servico = {}) => {
  const baseDate = servico?.date ? new Date(servico.date) : null;
  if (!baseDate || !servico?.horaInicial || !servico?.horaFinal) return null;

  const start = new Date(baseDate);
  const [hIni, mIni] = String(servico.horaInicial).split(':').map(Number);
  start.setHours(hIni, mIni, 0, 0);

  const end = new Date(baseDate);
  const [hFim, mFim] = String(servico.horaFinal).split(':').map(Number);
  end.setHours(hFim, mFim, 0, 0);

  if (end.getTime() <= start.getTime()) {
    end.setDate(end.getDate() + 1);
  }

  return {
    start,
    end,
    durationHours: Number(((end.getTime() - start.getTime()) / 3600000).toFixed(2)),
  };
};

export const applyLatestEntryPrevalenceRule = (servicos = []) => {
  const enriched = (servicos || [])
    .map((servico) => {
      const window = getServiceTimeWindow(servico);
      return window ? { ...servico, __window: window } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.__window.start - b.__window.start);

  const kept = [];

  for (const current of enriched) {
    if (kept.length === 0) {
      kept.push(current);
      continue;
    }

    const last = kept[kept.length - 1];
    const diffHours =
      (current.__window.start.getTime() - last.__window.end.getTime()) / 3600000;

    if (diffHours < 4) {
      kept[kept.length - 1] = current;
    } else {
      kept.push(current);
    }
  }

  return kept.map(({ __window, ...servico }) => servico);
};

export const buildPoliceWorkSummary = (servicos = []) => {
  const groupedByPm = new Map();

  (servicos || []).forEach((servico) => {
    (servico?.equipe || []).forEach((pm) => {
      if (!pm?.matricula && !pm?.nome) return;

      const key =
        normalizeMatricula(pm?.matricula || `${pm?.posto || ''}-${pm?.nome || ''}`) ||
        `${pm?.posto || ''}-${pm?.nome || ''}`;

      if (!groupedByPm.has(key)) {
        groupedByPm.set(key, {
          key,
          posto: pm?.posto || '',
          matricula: pm?.matricula || '',
          nome: pm?.nome || '',
          nomeCompleto: pm?.nomeCompleto || pm?.nome || '',
          servicos: [],
        });
      }

      groupedByPm.get(key).servicos.push(servico);
    });
  });

  return Array.from(groupedByPm.values())
    .map((item) => {
      const servicosConsolidados = applyLatestEntryPrevalenceRule(item.servicos || []);
      const modalidades = {};
      const turnos = {};
      let horasTrabalhadas = 0;

      servicosConsolidados.forEach((servico) => {
        const horas = getServiceDurationHours(servico);
        horasTrabalhadas += horas;

        const turno = servico?.turno || '-';
        turnos[turno] = (turnos[turno] || 0) + 1;

        const modalidade = servico?.modalidade || 'OUTRA';
        modalidades[modalidade] = (modalidades[modalidade] || 0) + 1;
      });

      return {
        ...item,
        servicos: servicosConsolidados,
        horasTrabalhadas: Number(horasTrabalhadas.toFixed(2)),
        turnosTrabalhados: servicosConsolidados.length,
        turnos,
        modalidades,
        turnosResumo: Object.entries(turnos)
          .map(([k, v]) => `${k}: ${v}`)
          .join(' | '),
        modalidadesResumo: Object.entries(modalidades)
          .map(([k, v]) => `${k}: ${v}`)
          .join(' | '),
      };
    })
    .sort(
      (a, b) =>
        b.horasTrabalhadas - a.horasTrabalhadas ||
        b.turnosTrabalhados - a.turnosTrabalhados ||
        String(a.nome).localeCompare(String(b.nome), 'pt-BR')
    );
};