import React, { useState, useMemo } from 'react';
import { CalendarDays, Search, Calendar, Clock, MapPin } from 'lucide-react';
import { getNowFortaleza, getTodayFortalezaStr, getCurrentTimeFortalezaStr } from '../../utils/dateUtils';
import { normalizeLookupText } from '../../utils/stringUtils';
import {
  getEventReferenceWindow,
  getEventoAreaSelections,
  buildMissionMessage,
  isEventoAtivoAgora,
  isEventoFuturo,
} from '../../rules/eventRules';

export default function EventosScreen({ eventos = [], userData, isGestor = false }) {
  const [busca, setBusca] = useState('');
  const [statusFiltro, setStatusFiltro] = useState('ativos');
  const [eventoExpandido, setEventoExpandido] = useState(null);

  const referenciaAgora = getNowFortaleza();

  const eventosFiltrados = useMemo(() => {
    const termo = normalizeLookupText(busca);
    return (eventos || []).filter(evento => {
      if (statusFiltro === 'ativos' && !isEventoAtivoAgora(evento, referenciaAgora)) return false;
      if (statusFiltro === 'futuros' && !isEventoFuturo(evento, referenciaAgora)) return false;
      if (statusFiltro === 'encerrados' && (isEventoAtivoAgora(evento, referenciaAgora) || isEventoFuturo(evento, referenciaAgora))) return false;
      if (termo) {
        const base = normalizeLookupText([
          evento?.nomeEvento,
          evento?.naturezaEvento,
          evento?.municipio,
          evento?.endereco
        ].filter(Boolean).join(' '));
        if (!base.includes(termo)) return false;
      }
      return true;
    }).sort((a, b) => {
      const aWindow = getEventReferenceWindow(a);
      const bWindow = getEventReferenceWindow(b);
      return new Date(aWindow?.start || 0) - new Date(bWindow?.start || 0);
    });
  }, [eventos, busca, statusFiltro]);

  const totais = useMemo(() => ({
    ativos: (eventos || []).filter(e => isEventoAtivoAgora(e, referenciaAgora)).length,
    futuros: (eventos || []).filter(e => isEventoFuturo(e, referenciaAgora)).length,
    encerrados: (eventos || []).filter(e => !isEventoAtivoAgora(e, referenciaAgora) && !isEventoFuturo(e, referenciaAgora)).length,
  }), [eventos]);

  const getStatusBadge = (evento) => {
    if (isEventoAtivoAgora(evento, referenciaAgora)) return { label: 'EM ANDAMENTO', className: 'bg-green-100 text-green-800 border-green-300' };
    if (isEventoFuturo(evento, referenciaAgora)) return { label: 'AGENDADO', className: 'bg-blue-100 text-blue-800 border-blue-300' };
    return { label: 'ENCERRADO', className: 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 border-gray-300 dark:border-gray-600' };
  };

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
              <CalendarDays size={24} className="text-[#004b23]" />
              {isGestor ? 'Eventos – visão geral' : 'Eventos em minha área'}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Referência oficial: UTC-3 (Brasília) – {getTodayFortalezaStr().split('-').reverse().join('/')} às {getCurrentTimeFortalezaStr()}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <button type="button" onClick={() => setStatusFiltro('ativos')} className={`rounded-xl border px-3 py-2 ${statusFiltro === 'ativos' ? 'bg-green-50 border-green-300 text-green-800' : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'}`}>
              <div className="text-[10px] font-bold uppercase">Ativos</div>
              <div className="text-lg font-black">{totais.ativos}</div>
            </button>
            <button type="button" onClick={() => setStatusFiltro('futuros')} className={`rounded-xl border px-3 py-2 ${statusFiltro === 'futuros' ? 'bg-blue-50 border-blue-300 text-blue-800' : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'}`}>
              <div className="text-[10px] font-bold uppercase">Futuros</div>
              <div className="text-lg font-black">{totais.futuros}</div>
            </button>
            <button type="button" onClick={() => setStatusFiltro('encerrados')} className={`rounded-xl border px-3 py-2 ${statusFiltro === 'encerrados' ? 'bg-gray-200 border-gray-400 text-gray-700 dark:text-gray-300' : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'}`}>
              <div className="text-[10px] font-bold uppercase">Encerrados</div>
              <div className="text-lg font-black">{totais.encerrados}</div>
            </button>
          </div>
        </div>
        <div className="mt-4 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={busca}
            onChange={e => setBusca(e.target.value)}
            placeholder="Buscar por nome, natureza, município ou endereço..."
            className="w-full pl-10 pr-3 py-3 border rounded-xl text-sm uppercase"
          />
        </div>
      </div>

      {eventosFiltrados.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border p-10 text-center text-gray-500 dark:text-gray-400">
          <CalendarDays size={44} className="mx-auto mb-3 text-gray-300" />
          <p className="font-bold">Nenhum evento encontrado para este filtro.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {eventosFiltrados.map(evento => {
            const badge = getStatusBadge(evento);
            const areas = getEventoAreaSelections(evento);
            const mapaUrl = evento?.endereco ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(evento.endereco)}` : '';
            return (
              <button
                key={evento.id}
                type="button"
                onClick={() => setEventoExpandido(eventoExpandido === evento.id ? null : evento.id)}
                className="w-full text-left bg-white dark:bg-gray-800 rounded-2xl shadow-sm border hover:shadow-md transition overflow-hidden"
              >
                <div className="p-5">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-2">
                      <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] font-bold ${badge.className}`}>
                        <span>{badge.label}</span>
                      </div>
                      <h3 className="text-lg font-black text-gray-900">{evento?.nomeEvento || 'EVENTO SEM NOME'}</h3>
                      <div className="flex flex-wrap gap-3 text-sm text-gray-600 dark:text-gray-400">
                        <span className="flex items-center gap-1"><Calendar size={14} /> {String(evento?.dataInicial || '').split('-').reverse().join('/')} a {String(evento?.dataFinal || '').split('-').reverse().join('/')}</span>
                        <span className="flex items-center gap-1"><Clock size={14} /> {evento?.horaInicial || '--:--'} às {evento?.horaFinal || '--:--'}</span>
                        <span className="flex items-center gap-1"><MapPin size={14} /> {evento?.municipio || 'N/I'}</span>
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 font-semibold">
                      Toque para {eventoExpandido === evento.id ? 'recolher' : 'ver detalhes'}
                    </div>
                  </div>

                  {eventoExpandido === evento.id && (
                    <div className="mt-4 border-t pt-4 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="bg-gray-50 dark:bg-gray-700 border rounded-xl p-3">
                          <div className="text-[11px] uppercase font-bold text-gray-500 dark:text-gray-400 mb-1">Natureza</div>
                          <div className="font-semibold text-gray-800 dark:text-gray-100">{evento?.naturezaEvento || '-'}</div>
                        </div>
                        <div className="bg-gray-50 dark:bg-gray-700 border rounded-xl p-3">
                          <div className="text-[11px] uppercase font-bold text-gray-500 dark:text-gray-400 mb-1">Endereço</div>
                          <div className="font-semibold text-gray-800 dark:text-gray-100">{evento?.endereco || '-'}</div>
                          {mapaUrl && (
                            <a href={mapaUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-700 text-xs font-bold mt-2 underline">
                              <MapPin size={12} /> Abrir no mapa
                            </a>
                          )}
                        </div>
                      </div>

                      {isEventoAtivoAgora(evento, referenciaAgora) && (
                        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
                          <div className="text-[11px] uppercase font-black text-orange-700 mb-1">Missão operacional</div>
                          <p className="text-sm text-orange-900 font-semibold">{buildMissionMessage(evento)}</p>
                        </div>
                      )}

                      <div>
                        <div className="text-[11px] uppercase font-bold text-gray-500 dark:text-gray-400 mb-2">Áreas cadastradas</div>
                        <div className="space-y-2">
                          {areas.map((area, idx) => (
                            <div key={`${evento.id}-${idx}`} className="bg-green-50 border border-green-200 rounded-xl p-3">
                              <div className="font-bold text-green-900 text-xs uppercase">{area?.opm || 'OPM NÃO INFORMADA'}</div>
                              <div className="font-semibold text-green-800 mt-1">{area?.areaLabel || area?.label || 'Área não informada'}</div>
                              {Array.isArray(area?.bairrosSelecionados) && area.bairrosSelecionados.length > 0 && (
                                <div className="text-xs text-green-700 mt-1">Bairros: {area.bairrosSelecionados.join(', ')}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
