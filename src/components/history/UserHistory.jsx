import React, { useState, useMemo } from 'react';
import { Download, Eye, Printer, Trash2, XCircle } from 'lucide-react';
import { matriculasMatch } from '../../utils/stringUtils';
import { getNowFortaleza } from '../../utils/dateUtils';
import { getServiceAuditLines } from '../../utils/serviceUtils';
import {
  isServiceActive,
  getServiceDurationHours,
  getServicePmCount,
  getServiceDisplayLabel,
} from '../../rules/serviceRules';
import {
  getEventosAtivosParaServico,
  buildMissionMessage,
} from '../../rules/eventRules';
import { buildPoliceWorkSummary } from '../../rules/rankingRules';

function PoliceProfileModal({ profile, onClose }) {
  const servicosOrdenados = [...(profile?.servicos || [])].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-auto p-6 space-y-5 animate-fadeIn">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-black text-indigo-900">Ficha do Policial</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Resumo de horas e turnos trabalhados no período filtrado.</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:bg-gray-700"><XCircle size={20} className="text-gray-500 dark:text-gray-400" /></button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="bg-gray-50 dark:bg-gray-700 rounded-xl border p-4 md:col-span-2"><p className="text-xs uppercase font-bold text-gray-500 dark:text-gray-400">Policial</p><p className="text-lg font-black text-[#004b23] mt-1">{profile?.posto} {profile?.nomeCompleto || profile?.nome}</p><p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Matrícula: {profile?.matricula || '--'}</p></div>
          <div className="bg-gray-50 dark:bg-gray-700 rounded-xl border p-4"><p className="text-xs uppercase font-bold text-gray-500 dark:text-gray-400">Horas trabalhadas</p><p className="text-3xl font-black text-indigo-700 mt-2">{Number(profile?.horasTrabalhadas || 0).toFixed(1)}h</p></div>
          <div className="bg-gray-50 dark:bg-gray-700 rounded-xl border p-4"><p className="text-xs uppercase font-bold text-gray-500 dark:text-gray-400">Turnos trabalhados</p><p className="text-3xl font-black text-orange-600 mt-2">{profile?.turnosTrabalhados || 0}</p></div>
          <div className="bg-gray-50 dark:bg-gray-700 rounded-xl border p-4"><p className="text-xs uppercase font-bold text-gray-500 dark:text-gray-400">Resumo turnos</p><p className="text-sm font-bold text-gray-700 dark:text-gray-300 mt-2">{profile?.turnosResumo || '--'}</p></div>
        </div>
        <div className="md:hidden text-[11px] text-gray-500 dark:text-gray-400 font-semibold bg-white dark:bg-gray-800 border rounded-lg px-3 py-2">Deslize a tabela horizontalmente para visualizar o histórico do policial.</div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border overflow-x-auto">
          <table className="min-w-[820px] md:min-w-full text-xs md:text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-400 uppercase text-[11px]"><tr><th className="px-3 py-3 text-left">Data</th><th className="px-3 py-3 text-left">Turno</th><th className="px-3 py-3 text-left">Horas</th><th className="px-3 py-3 text-left">Modalidade</th><th className="px-3 py-3 text-left">Prefixo(s)</th><th className="px-3 py-3 text-left">Área</th></tr></thead>
            <tbody>
              {servicosOrdenados.map(servico => <tr key={servico.id} className="border-t"><td className="px-3 py-3">{servico.date ? new Date(servico.date).toLocaleDateString() : '--'}</td><td className="px-3 py-3">{servico.turno || '--'}</td><td className="px-3 py-3 font-bold">{getServiceDurationHours(servico)}h</td><td className="px-3 py-3">{servico.modalidade || '--'}</td><td className="px-3 py-3 font-bold text-[#004b23]">{getServiceDisplayLabel(servico)}</td><td className="px-3 py-3">{servico.areaAtuacao || '--'}</td></tr>)}
            </tbody>
          </table>
          {servicosOrdenados.length === 0 && <p className="p-4 text-gray-500 dark:text-gray-400">Nenhum serviço encontrado para este policial no período.</p>}
        </div>
      </div>
    </div>
  );
}

export default function UserHistory({ servicos, viaturas, setPrintLayout, setViewService, isGestor, isDev, onDeleteService, userData, eventosApoios = [] }) {
  // Validações defensivas para evitar erros de renderização
  if (!servicos || !viaturas || !setPrintLayout || !setViewService || !userData || !onDeleteService) {
    console.warn('[UserHistory] Props inválidas recebidas:', { servicos, viaturas, setPrintLayout, setViewService, userData, onDeleteService });
    return <div className="p-6 text-center text-gray-500">Erro ao carregar histórico. Propriedades ausentes.</div>;
  }

  const [filterDataIni, setFilterDataIni] = useState('');
  const [filterDataFim, setFilterDataFim] = useState('');
  const [filterPrefixo, setFilterPrefixo] = useState('');
  const [filterMotorista, setFilterMotorista] = useState('');
  const [viewMode, setViewMode] = useState('table');
  const [gestaoTab, setGestaoTab] = useState('historico');
  const [selectedPolice, setSelectedPolice] = useState(null);

  // ===== NOVOS ESTADOS PARA PAGINAÇÃO =====
  const [linhasPorPagina, setLinhasPorPagina] = useState(20);
  const [paginaAtual, setPaginaAtual] = useState(1);

  const prefixOptions = useMemo(() => {
    const servicePrefixes = (servicos || []).flatMap(c => {
      if (c.modalidade === 'MOTOPATRULHAMENTO') return Object.values(c.motosEquipe || {}).map(m => m?.prefixo).filter(Boolean);
      return [c.prefixo || c.modalidade].filter(Boolean);
    });
    return Array.from(new Set([...(viaturas || []).map(v => v.prefixo).filter(Boolean), ...servicePrefixes])).sort((a, b) => String(a).localeCompare(String(b), 'pt-BR'));
  }, [servicos, viaturas]);

  const filteredServices = (servicos || []).filter(c => {
    const d = c.date ? c.date.split('T')[0] : '';
    if (filterDataIni && d < filterDataIni) return false;
    if (filterDataFim && d > filterDataFim) return false;
    if (filterPrefixo) {
      if (c.modalidade === 'MOTOPATRULHAMENTO') {
        const hasMoto = Object.values(c.motosEquipe || {}).some(m => m?.prefixo === filterPrefixo);
        if (!hasMoto) return false;
      } else {
        if ((c.prefixo || c.modalidade) !== filterPrefixo) return false;
      }
    }
    if (filterMotorista) {
       const termo = filterMotorista.toUpperCase();
       const matMatch = c.equipe?.some(eq => matriculasMatch(eq.matricula, termo) || String(eq.matricula || '').includes(termo));
       const nomeMatch = c.equipe?.some(eq => (eq.nome||'').toUpperCase().includes(termo));
       if (!matMatch && !nomeMatch) return false;
    }
    return true;
  });

  const policeSummary = useMemo(() => buildPoliceWorkSummary(filteredServices), [filteredServices]);

  // ===== LÓGICA DE PAGINAÇÃO =====
  const totalPaginas = linhasPorPagina === 999999 ? 1 : Math.ceil(filteredServices.length / linhasPorPagina);
  const indiceInicial = (paginaAtual - 1) * (linhasPorPagina === 999999 ? filteredServices.length : linhasPorPagina);
  const indiceFinal = linhasPorPagina === 999999 ? filteredServices.length : indiceInicial + linhasPorPagina;
  const servicosPaginados = filteredServices.slice(indiceInicial, indiceFinal);

  const handleMudarPaginacao = (novasLinhas) => {
    setLinhasPorPagina(novasLinhas);
    setPaginaAtual(1);
  };

  const activeMissionEvents = useMemo(() => {
    if (!userData?.matricula) return [];
    const activeServices = (servicos || []).filter(s => isServiceActive(s) && (s.equipe || []).some(eq => matriculasMatch(eq.matricula, userData.matricula)));
    const events = activeServices.flatMap(service => getEventosAtivosParaServico(eventosApoios, service, getNowFortaleza()).map(evento => ({ evento, service })));
    const seen = new Set();
    return events.filter(item => {
      const key = item.evento?.id || `${item.evento?.nomeEvento}-${item.evento?.dataInicial}-${item.evento?.horaInicial}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [servicos, userData, eventosApoios]);

  const exportCSV = () => {
    const headers = ['Data', 'Turno', 'Horas', 'OPM', 'Modalidade', 'Prefixo(s)', 'Nº HT', 'Equipe (Posto-Nome-Matricula)', 'Qtd PM', 'Area', 'Hora Inicial', 'Hora Final', 'Avarias', 'Auditoria'];
    const rows = filteredServices.map(c => {
      const avarias = Object.values(c.itens || {}).filter(i => i.status === 'Alterado').length;
      const equipeStr = c.equipe?.map(e => `${e.posto} ${e.nome} (${e.matricula})`).join(' | ');
      const prefixoFormatado = c.modalidade === 'MOTOPATRULHAMENTO'
        ? Object.values(c.motosEquipe || {}).map(m => m?.prefixo).filter(Boolean).join(', ')
        : (c.prefixo || c.modalidade);
      const d = c.date ? new Date(c.date).toLocaleDateString() : '';
      const auditLines = c.auditoriaLinhas?.length ? c.auditoriaLinhas : getServiceAuditLines(c);
      const auditoria = auditLines.length ? auditLines.join(' | ') : (c.trocaRegistrada ? (c.conflitoAudit || 'Transferência Automática') : 'Normal');
      return [`"${d}"`,`"${c.turno || ''}"`,`"${getServiceDurationHours(c)}"`,`"${c.opm || ''}"`,`"${c.modalidade || ''}"`,`"${prefixoFormatado}"`,`"${c.ht || ''}"`,`"${equipeStr}"`,`"${getServicePmCount(c)}"`,`"${c.areaAtuacao || ''}"`,`"${c.horaInicial || ''}"`,`"${c.horaFinal || ''}"`,`"${avarias}"`,`"${auditoria}"`].join(';');
    });
    const csvContent = "\uFEFF" + [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Historico_EntradaServico_VTR.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:justify-between md:items-end space-y-4 md:space-y-0">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{isGestor ? 'Histórico Geral de Entradas de Serviço' : 'Meu Histórico de Serviço'}</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Visualização padrão em Lista/Tabela, com opção em Cards. {isGestor ? 'Para gestores, também há o painel de ficha e ranking de policiais.' : ''}</p>
        </div>
        <div className="flex flex-wrap gap-2 justify-end">
          {isGestor && (
            <div className="flex bg-white dark:bg-gray-800 border rounded-lg p-1 shadow-sm">
              <button onClick={() => setGestaoTab('historico')} className={`px-3 py-2 text-xs font-bold rounded ${gestaoTab === 'historico' ? 'bg-indigo-700 text-white' : 'text-gray-600 dark:text-gray-400'}`}>Histórico</button>
              <button onClick={() => setGestaoTab('ranking')} className={`px-3 py-2 text-xs font-bold rounded ${gestaoTab === 'ranking' ? 'bg-indigo-700 text-white' : 'text-gray-600 dark:text-gray-400'}`}>Ficha / Ranking PM</button>
            </div>
          )}
          {gestaoTab === 'historico' && (
            <div className="flex bg-white dark:bg-gray-800 border rounded-lg p-1 shadow-sm">
              <button onClick={() => setViewMode('table')} className={`px-3 py-2 text-xs font-bold rounded ${viewMode === 'table' ? 'bg-[#004b23] text-white' : 'text-gray-600 dark:text-gray-400'}`}>Lista / Tabela</button>
              <button onClick={() => setViewMode('cards')} className={`px-3 py-2 text-xs font-bold rounded ${viewMode === 'cards' ? 'bg-[#004b23] text-white' : 'text-gray-600 dark:text-gray-400'}`}>Cards</button>
            </div>
          )}
          <button onClick={exportCSV} className="bg-gray-800 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-gray-700 shadow-sm text-sm font-bold">
            <Download size={18} /> <span>Exportar CSV (Excel)</span>
          </button>
        </div>
      </div>

      {activeMissionEvents.length > 0 && (
        <div className="space-y-3">
          {activeMissionEvents.map(({ evento }, idx) => (
            <div key={evento.id || idx} className="bg-orange-50 border border-orange-200 rounded-xl p-4 text-orange-900 shadow-sm">
              <p className="text-xs font-black uppercase mb-1">MISSÃO ATIVA NA ÁREA</p>
              <p className="text-sm font-semibold">{buildMissionMessage(evento)}</p>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Data Inicial</label>
          <input type="date" className="p-2 border rounded text-sm w-full" value={filterDataIni} onChange={e => setFilterDataIni(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Data Final</label>
          <input type="date" className="p-2 border rounded text-sm w-full" value={filterDataFim} onChange={e => setFilterDataFim(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Viatura / Modalidade</label>
          <select className="p-2 border rounded text-sm w-full uppercase" value={filterPrefixo} onChange={e => setFilterPrefixo(e.target.value.toUpperCase())}>
            <option value="">Todas</option>
            {prefixOptions.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        {isGestor && (
          <div>
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Procurar PM na Equipe</label>
            <input type="text" placeholder="Nome ou Matrícula..." className="p-2 border rounded text-sm w-full uppercase" value={filterMotorista} onChange={e => setFilterMotorista(e.target.value.toUpperCase())} />
          </div>
        )}
      </div>

      {isGestor && gestaoTab === 'ranking' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl border shadow-sm p-4"><p className="text-xs uppercase font-bold text-gray-500 dark:text-gray-400">PMs no período</p><p className="text-3xl font-black text-indigo-700 mt-2">{policeSummary.length}</p></div>
            <div className="bg-white dark:bg-gray-800 rounded-xl border shadow-sm p-4"><p className="text-xs uppercase font-bold text-gray-500 dark:text-gray-400">Horas totais lançadas</p><p className="text-3xl font-black text-[#004b23] mt-2">{policeSummary.reduce((acc, item) => acc + item.horasTrabalhadas, 0).toFixed(1)}h</p></div>
            <div className="bg-white dark:bg-gray-800 rounded-xl border shadow-sm p-4"><p className="text-xs uppercase font-bold text-gray-500 dark:text-gray-400">Turnos totais lançados</p><p className="text-3xl font-black text-orange-600 mt-2">{policeSummary.reduce((acc, item) => acc + item.turnosTrabalhados, 0)}</p></div>
          </div>
          <div className="md:hidden text-[11px] text-gray-500 dark:text-gray-400 font-semibold bg-white dark:bg-gray-800 border rounded-lg px-3 py-2">Deslize a tabela horizontalmente para visualizar o ranking completo.</div>
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border overflow-x-auto">
            <table className="min-w-[900px] md:min-w-full text-xs md:text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-400 uppercase text-[11px]">
                <tr>
                  <th className="px-3 py-3 text-left">#</th>
                  <th className="px-3 py-3 text-left">Posto/Graduação</th>
                  <th className="px-3 py-3 text-left">Matrícula</th>
                  <th className="px-3 py-3 text-left">Nome completo</th>
                  <th className="px-3 py-3 text-center">Horas trabalhadas</th>
                  <th className="px-3 py-3 text-center">Turnos trabalhados</th>
                  <th className="px-3 py-3 text-right">Ficha</th>
                </tr>
              </thead>
              <tbody>
                {policeSummary.map((pm, index) => (
                  <tr key={pm.key} className="border-t hover:bg-gray-50 dark:bg-gray-700">
                    <td className="px-3 py-3 font-black text-indigo-700">{index + 1}</td>
                    <td className="px-3 py-3">{pm.posto || '--'}</td>
                    <td className="px-3 py-3 font-mono">{pm.matricula || '--'}</td>
                    <td className="px-3 py-3">{pm.nomeCompleto || pm.nome || '--'}</td>
                    <td className="px-3 py-3 text-center font-bold">{pm.horasTrabalhadas.toFixed(1)}h</td>
                    <td className="px-3 py-3 text-center font-bold">{pm.turnosTrabalhados}</td>
                    <td className="px-3 py-3 text-right"><button onClick={() => setSelectedPolice(pm)} className="text-xs flex items-center ml-auto bg-white dark:bg-gray-800 border border-gray-300 px-3 py-1.5 rounded hover:bg-gray-100 dark:bg-gray-700 shadow-sm font-semibold"><Eye size={13} className="mr-1"/>Abrir ficha</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {policeSummary.length === 0 && <p className="p-4 text-gray-500 dark:text-gray-400">Nenhum policial encontrado com os filtros selecionados.</p>}
          </div>
        </div>
      ) : viewMode === 'table' ? (
        <>
        <div className="md:hidden text-[11px] text-gray-500 dark:text-gray-400 font-semibold bg-white dark:bg-gray-800 border rounded-lg px-3 py-2">Deslize a tabela horizontalmente para visualizar todas as colunas do histórico.</div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border overflow-x-auto">
          <table className="min-w-[1200px] md:min-w-full text-xs md:text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-400 uppercase text-[11px]">
              <tr>
                <th className="px-3 py-3 text-left">Data</th>
                <th className="px-3 py-3 text-left">Turno</th>
                <th className="px-3 py-3 text-left">Horas</th>
                <th className="px-3 py-3 text-left">Modalidade</th>
                <th className="px-3 py-3 text-left">Prefixo(s)</th>
                <th className="px-3 py-3 text-left">Nº do HT</th>
                <th className="px-3 py-3 text-left">KM Atual</th>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Saldo Cartão</th>
                <th className="px-3 py-3 text-left">Equipe</th>
                <th className="px-3 py-3 text-left">Área</th>
                <th className="px-3 py-3 text-center">Efetivo empregado</th>
                <th className="px-3 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {servicosPaginados.map(c => {
                const prefix = c.modalidade === 'MOTOPATRULHAMENTO' ? Object.values(c.motosEquipe || {}).map(m => m?.prefixo).filter(Boolean).join(' / ') : (c.prefixo || c.modalidade);
                return (
                  <tr key={c.id} className="border-t hover:bg-gray-50 dark:bg-gray-700">
                    <td className="px-3 py-3 whitespace-nowrap">{c.date ? new Date(c.date).toLocaleDateString() : '--'}</td>
                    <td className="px-3 py-3">{c.turno || '--'}</td>
                    <td className="px-3 py-3 font-bold">{getServiceDurationHours(c)}h</td>
                    <td className="px-3 py-3">{c.modalidade || '--'}</td>
                    <td className="px-3 py-3 font-bold text-[#004b23]">{prefix}</td>
                    <td className="px-3 py-3 font-bold text-indigo-700">{c.ht || '--'}</td>
                    <td className="px-3 py-3 font-bold text-gray-600 dark:text-gray-400">{c.kmAtual || '-'} KM</td>
                    <td className="px-4 py-3 text-sm font-bold text-green-700">{c?.saldoCartao || '-'}</td>
                    <td className="px-3 py-3 max-w-[320px]">{(c.equipe || []).map(pm => `${pm.posto} ${pm.nome}`).join(' | ') || '--'}</td>
                    <td className="px-3 py-3">{c.areaAtuacao || '--'}</td>
                    <td className="px-3 py-3 text-center font-bold">{getServicePmCount(c)}</td>
                    <td className="px-3 py-3"><div className="flex justify-end gap-2">{isDev && <button onClick={() => { if(window.confirm('Tem a certeza que deseja apagar este registo permanentemente?')) onDeleteService(c.id) }} className="text-red-500 hover:bg-red-100 p-1.5 rounded mr-auto" title="Apagar Permanentemente"><Trash2 size={16}/></button>}<button onClick={() => setViewService(c)} className="text-xs flex items-center bg-white dark:bg-gray-800 border border-gray-300 px-3 py-1.5 rounded hover:bg-gray-100 dark:bg-gray-700 shadow-sm font-semibold"><Eye size={13} className="mr-1"/>Ver</button><button onClick={() => setPrintLayout({ type: 'checklist', data: c })} className="text-xs flex items-center bg-[#004b23] text-white px-3 py-1.5 rounded hover:bg-green-800 shadow-sm font-semibold"><Printer size={13} className="mr-1"/>PDF</button></div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredServices.length === 0 && <p className="p-4 text-gray-500 dark:text-gray-400">Nenhum serviço encontrado com estes filtros.</p>}
        </div>

        {/* ===== SEÇÃO DE PAGINAÇÃO ===== */}
        {filteredServices.length > 0 && (
          <div className="p-4 bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            {/* Seletor de Linhas por Página */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Linhas por página:</label>
              <select
                value={linhasPorPagina}
                onChange={(e) => handleMudarPaginacao(parseInt(e.target.value))}
                className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 font-semibold focus:ring-[#004b23]"
              >
                <option value={10}>10 linhas</option>
                <option value={20}>20 linhas</option>
                <option value={30}>30 linhas</option>
                <option value={40}>40 linhas</option>
                <option value={50}>50 linhas</option>
                <option value={100}>100 linhas</option>
                <option value={999999}>Todas as linhas</option>
              </select>
            </div>

            {/* Info de Paginação e Controles */}
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Mostrando {servicosPaginados.length > 0 ? indiceInicial + 1 : 0} até {Math.min(indiceFinal, filteredServices.length)} de {filteredServices.length} registos
              </span>

              {totalPaginas > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPaginaAtual(Math.max(1, paginaAtual - 1))}
                    disabled={paginaAtual === 1}
                    className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    ← Anterior
                  </button>

                  <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                    Página {paginaAtual} de {totalPaginas}
                  </span>

                  <button
                    onClick={() => setPaginaAtual(Math.min(totalPaginas, paginaAtual + 1))}
                    disabled={paginaAtual === totalPaginas}
                    className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    Próxima →
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
        </>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map(c => {
             const avarias = Object.values(c?.itens || {}).filter(i => i?.status === 'Alterado').length;
             const cmde = c.equipe?.[0];
             let vtrDisplay = c.prefixo || c.modalidade;
             if (c.modalidade === 'MOTOPATRULHAMENTO' && c.motosEquipe) {
               const prefixes = Object.values(c.motosEquipe).map(m => m?.prefixo).filter(Boolean);
               if (prefixes.length > 0) vtrDisplay = prefixes.join(' / ');
             }
             return (
               <div key={c.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden border-t-4 border-[#004b23] relative">
                 <div className="p-5">
                   <div className="flex justify-between items-start mb-2">
                     <div>
                       <h3 className="text-xl font-bold text-[#004b23] truncate max-w-[150px]" title={vtrDisplay}>{vtrDisplay}</h3>
                       <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase font-bold">{c.modalidade}</p>
                     </div>
                     <div className="text-right">
                       <span className="text-xs text-gray-800 dark:text-gray-100 font-bold block">{c.date ? new Date(c.date).toLocaleDateString() : '--'}</span>
                       <span className="text-[10px] text-gray-500 dark:text-gray-400">{c.horaInicial} - {c.horaFinal}</span>
                     </div>
                   </div>
                   <div className="my-3 bg-gray-50 dark:bg-gray-700 p-2 rounded border border-gray-100">
                     <p className="text-gray-800 dark:text-gray-100 text-xs font-bold truncate">CMDE: {cmde?.posto} {cmde?.nome || c.userName}</p>
                     <p className="text-gray-500 dark:text-gray-400 text-[10px] truncate w-full" title={c.areaAtuacao}>Área: {c.areaAtuacao}</p>
                   </div>
                   <div className="flex items-center justify-between text-xs bg-gray-50 dark:bg-gray-700 rounded-lg border p-2 mb-2"><span className="font-bold text-gray-600 dark:text-gray-400 uppercase">Efetivo empregado</span><span className="text-lg font-black text-[#004b23]">{getServicePmCount(c)}</span></div>
                   {((c.auditoriaLinhas?.length > 0) || getServiceAuditLines(c).length > 0 || c.trocaRegistrada) && <span className="text-[9px] bg-orange-100 text-orange-800 px-2 py-1 rounded block mb-2 w-max border border-orange-200 max-w-full" title={((c.auditoriaLinhas?.length ? c.auditoriaLinhas : getServiceAuditLines(c)) || [c.conflitoAudit]).join(' | ')}>Auditoria: {((c.auditoriaLinhas?.length ? c.auditoriaLinhas : getServiceAuditLines(c))?.[0] || c.conflitoAudit)}</span>}
                   {c.modalidade !== 'POSTO FIXO' && c.modalidade !== 'A PÉ' && (
                      <div className="flex space-x-2 mt-2">
                        {avarias === 0 ? <span className="bg-green-100 text-green-800 text-[10px] px-2 py-0.5 rounded font-bold">Sem Avarias</span> : <span className="bg-red-100 text-red-800 text-[10px] px-2 py-0.5 rounded font-bold">{avarias} Avarias</span>}
                        <span className="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-[10px] px-2 py-0.5 rounded font-bold">{c.kmAtual} KM</span>
                      </div>
                   )}
                 </div>
                 <div className="bg-gray-50 dark:bg-gray-700 p-3 border-t flex justify-end space-x-2 items-center">
                    {isDev && <button onClick={() => { if(window.confirm('Tem a certeza que deseja apagar este registo permanentemente?')) onDeleteService(c.id) }} className="text-red-500 hover:bg-red-100 p-1.5 rounded mr-auto" title="Apagar Permanentemente"><Trash2 size={16}/></button>}
                    <button onClick={() => setViewService(c)} className="text-sm flex items-center bg-white dark:bg-gray-800 border border-gray-300 px-3 py-1 rounded hover:bg-gray-100 dark:bg-gray-700 shadow-sm font-semibold"><Eye size={14} className="mr-1"/> Visualizar</button>
                    <button onClick={() => setPrintLayout({ type: 'checklist', data: c })} className="text-sm flex items-center bg-[#004b23] text-white px-3 py-1 rounded hover:bg-green-800 shadow-sm font-semibold"><Printer size={14} className="mr-1"/> PDF</button>
                 </div>
               </div>
             );
          })}
          {filteredServices.length === 0 && <p className="text-gray-500 dark:text-gray-400">Nenhum serviço encontrado com estes filtros.</p>}
        </div>
      )}

      {selectedPolice && <PoliceProfileModal profile={selectedPolice} onClose={() => setSelectedPolice(null)} />}
    </div>
  );
}
