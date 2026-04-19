import React, { useState, useMemo } from 'react';
import {
  Shield, Users, Car, Activity, MapPin, Briefcase, ClipboardList,
  Download, Eye, UserMinus, XCircle, Phone, MessageCircle
} from 'lucide-react';
import { getTodayFortalezaStr, getCurrentTimeFortalezaStr, getNowFortaleza, parseDateAndTimeLocal } from '../../utils/dateUtils';
import { enrichActiveServicesWithAudit, buildServiceSnapshot } from '../../utils/serviceUtils';
import { inferMunicipioServico, getServiceDisplayLabel, getServicePmCount } from '../../rules/serviceRules';
import { MODALIDADES, OPMS } from '../../constants/fleet';

export default function AdminEquipesAtivas({ servicos, setViewService, onBaixarEquipe, userData, userWeight, usersDb }) {
  const [filterModalidade, setFilterModalidade] = useState('');
  const [filterOpm, setFilterOpm] = useState('');
  const [filterBusca, setFilterBusca] = useState('');
  const [kpiFilter, setKpiFilter] = useState('all');
  const [selectedEquipe, setSelectedEquipe] = useState(null);
  const [motivoBaixa, setMotivoBaixa] = useState('');
  const [savingBaixa, setSavingBaixa] = useState(false);
  const [viewMode, setViewMode] = useState('table');
  const [timelineMode, setTimelineMode] = useState('realtime');
  const [historyDate, setHistoryDate] = useState(getTodayFortalezaStr());
  const [historyTime, setHistoryTime] = useState(getCurrentTimeFortalezaStr());

  // Função para extrair CMDE e seu telefone
  const getCmdeInfo = (equipe) => {
    const cmde = (equipe.pmsAtuais || []).find(pm => pm.funcao === 'CMDE DA EQUIPE');
    if (!cmde) return null;
    const userData = (usersDb || []).find(u => u.matricula === cmde.matricula);
    return {
      nome: cmde.nome,
      matricula: cmde.matricula,
      posto: cmde.posto,
      telefone: userData?.telefone || cmde.telefone || null
    };
  };

  const referenceDate = useMemo(() => {
    if (timelineMode !== 'history' || !historyDate || !historyTime) return getNowFortaleza();
    return parseDateAndTimeLocal(historyDate, historyTime) || getNowFortaleza();
  }, [timelineMode, historyDate, historyTime]);

  const equipesBase = useMemo(() => timelineMode === 'history'
    ? buildServiceSnapshot(servicos || [], referenceDate)
    : enrichActiveServicesWithAudit(servicos || []), [servicos, timelineMode, referenceDate]);

  const podeBaixarEquipe = userWeight >= 3 && timelineMode !== 'history';

  const equipesBasePorOpm = useMemo(() => {
    return (equipesBase || []).filter(eq => {
      if (!filterOpm) return true;
      return String(eq?.opm || '').trim().toUpperCase() === String(filterOpm).trim().toUpperCase();
    });
  }, [equipesBase, filterOpm]);

  const municipiosAtivos = Array.from(
    new Set(
      equipesBasePorOpm
        .map(inferMunicipioServico)
        .filter(Boolean)
        .filter(m => m !== 'N/I')
    )
  );

  const municipiosResumo = useMemo(() => {
    const mapa = new Map();
    equipesBasePorOpm.forEach(eq => {
      const municipio = inferMunicipioServico(eq);
      if (!municipio || municipio === 'N/I') return;
      mapa.set(municipio, (mapa.get(municipio) || 0) + 1);
    });
    return Array.from(mapa.entries())
      .map(([municipio, quantidade]) => ({ municipio, quantidade }))
      .sort((a, b) => b.quantidade - a.quantidade || a.municipio.localeCompare(b.municipio, 'pt-BR'));
  }, [equipesBasePorOpm]);

  const totalPMs = new Set(
    equipesBasePorOpm.flatMap(eq => (eq.pmsAtuais || []).map(pm => pm.matricula))
  ).size;

  const totalVtr = equipesBasePorOpm.filter(e => e.modalidade && e.modalidade.includes('VIATURA')).length;
  const totalMoto = equipesBasePorOpm.filter(e => e.modalidade === 'MOTOPATRULHAMENTO' || e.modalidade === 'MOTOCICLETA').length;
  const totalAPe = equipesBasePorOpm.filter(e => e.modalidade === 'A PÉ' || e.modalidade === 'POSTO FIXO').length;
  const totalDrso = equipesBasePorOpm.filter(e => String(e.tipoServico || '').toUpperCase() === 'DRSO').length;
  const totalOrdinario = equipesBasePorOpm.filter(e => String(e.tipoServico || '').toUpperCase() === 'ORDINÁRIO').length;

  const filteredEquipes = equipesBase.filter(c => {
    if (kpiFilter === 'VIATURA' && (!c.modalidade || !c.modalidade.includes('VIATURA'))) return false;
    if (kpiFilter === 'MOTOCICLETA' && c.modalidade !== 'MOTOPATRULHAMENTO') return false;
    if (kpiFilter === 'A PÉ / FIXO' && c.modalidade !== 'POSTO FIXO' && c.modalidade !== 'A PÉ') return false;
    if (kpiFilter === 'DRSO' && (c.tipoServico || '').toUpperCase() !== 'DRSO') return false;
    if (kpiFilter === 'ORDINARIO' && (c.tipoServico || '').toUpperCase() !== 'ORDINÁRIO') return false;
    if (filterModalidade && c.modalidade !== filterModalidade) return false;
    if (filterOpm && c.opm !== filterOpm && c.opmOutra !== filterOpm) return false;
    if (filterBusca) {
      const termo = filterBusca.toUpperCase();
      const matchPrefixo = getServiceDisplayLabel(c).toUpperCase().includes(termo);
      const matchArea = (c.areaAtuacao || '').toUpperCase().includes(termo);
      const matchMunicipio = inferMunicipioServico(c).toUpperCase().includes(termo);
      const matchMembro = c.equipe?.some(eq => (eq.nome || '').toUpperCase().includes(termo) || String(eq.matricula || '').includes(termo));
      if (!matchPrefixo && !matchArea && !matchMembro && !matchMunicipio) return false;
    }
    return true;
  });

  const exportCSV = () => {
    const headers = ['Status', 'Data', 'Horario', 'OPM', 'Município', 'Tipo Serviço', 'Modalidade', 'Prefixo(s)', 'Área de Atuacao', 'Efetivo Atual', 'Qtd PM', 'Efetivo Remanejado', 'Auditoria'];
    const rows = filteredEquipes.map(c => [
      timelineMode === 'history' ? 'HISTÓRICO' : 'ATIVO',
      c.date ? new Date(c.date).toLocaleDateString() : '',
      `${c.horaInicial || ''} às ${c.horaFinal || ''}`,
      c.opm || '',
      inferMunicipioServico(c),
      c.tipoServico || '',
      c.modalidade || '',
      getServiceDisplayLabel(c),
      c.areaAtuacao || '',
      (c.pmsAtuais || []).map(e => `${e.funcao}: ${e.posto} ${e.nome} (${e.matricula})`).join(' | '),
      getServicePmCount(c),
      (c.pmsRemanejados || []).map(e => `${e.funcao}: ${e.posto} ${e.nome} (${e.matricula})`).join(' | '),
      (c.auditoriaLinhas || []).join(' | ')
    ].map(v => `"${String(v || '').replaceAll('"', '""')}"`).join(';'));

    const csvContent = "﻿" + [headers.join(';'), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', timelineMode === 'history' ? 'Historico_Equipes_Servico.csv' : 'Relatorio_Equipes_Ativas.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const confirmarBaixa = async () => {
    if (!selectedEquipe) return;
    if (!motivoBaixa.trim()) { alert('Informe o motivo da baixa da equipe.'); return; }
    setSavingBaixa(true);
    const ok = await onBaixarEquipe?.(selectedEquipe.id, motivoBaixa);
    setSavingBaixa(false);
    if (ok) { setSelectedEquipe(null); setMotivoBaixa(''); }
  };

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:justify-between md:items-center">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-gray-100">Equipes em Serviço</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Controle em tempo real e histórico filtrável. O padrão agora abre em Lista/Tabela, com opção de Cards.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg p-1 shadow-sm">
            <button onClick={() => setTimelineMode('realtime')} className={`px-3 py-2 text-xs font-bold rounded ${timelineMode === 'realtime' ? 'bg-indigo-700 text-white' : 'text-gray-600 dark:text-gray-400'}`}>Tempo real</button>
            <button onClick={() => setTimelineMode('history')} className={`px-3 py-2 text-xs font-bold rounded ${timelineMode === 'history' ? 'bg-indigo-700 text-white' : 'text-gray-600 dark:text-gray-400'}`}>Histórico</button>
          </div>
          <div className="flex bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg p-1 shadow-sm">
            <button onClick={() => setViewMode('table')} className={`px-3 py-2 text-xs font-bold rounded ${viewMode === 'table' ? 'bg-[#004b23] text-white' : 'text-gray-600 dark:text-gray-400'}`}>Lista / Tabela</button>
            <button onClick={() => setViewMode('cards')} className={`px-3 py-2 text-xs font-bold rounded ${viewMode === 'cards' ? 'bg-[#004b23] text-white' : 'text-gray-600 dark:text-gray-400'}`}>Cards</button>
          </div>
          <button onClick={exportCSV} className="bg-[#004b23] text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-green-800 shadow-sm text-sm font-bold transition">
            <Download size={18} /> <span>Exportar Relatório</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-8 gap-3 md:gap-4">
        <button onClick={() => setKpiFilter('all')} className={`bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 text-left transition hover:scale-[1.02] ${kpiFilter === 'all' ? 'border-blue-600 ring-2 ring-blue-200 dark:ring-blue-900' : 'border-blue-300'}`}><p className="text-gray-500 dark:text-gray-400 text-[10px] font-bold uppercase mb-1">Equipes</p><div className="flex items-center"><Shield className="text-blue-600 mr-2" size={20}/><span className="text-xl font-bold dark:text-gray-100">{equipesBasePorOpm.length}</span></div></button>
        <button onClick={() => setKpiFilter('all')} className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 border-green-300 text-left transition hover:scale-[1.02]"><p className="text-gray-500 dark:text-gray-400 text-[10px] font-bold uppercase mb-1">PMs conectados</p><div className="flex items-center"><Users className="text-green-600 mr-2" size={20}/><span className="text-xl font-bold dark:text-gray-100">{totalPMs}</span></div></button>
        <button onClick={() => setKpiFilter('VIATURA')} className={`bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 text-left transition hover:scale-[1.02] ${kpiFilter === 'VIATURA' ? 'border-purple-600 ring-2 ring-purple-200 dark:ring-purple-900' : 'border-purple-300'}`}><p className="text-gray-500 dark:text-gray-400 text-[10px] font-bold uppercase mb-1">Patrulhas Auto</p><div className="flex items-center"><Car className="text-purple-600 mr-2" size={20}/><span className="text-xl font-bold dark:text-gray-100">{totalVtr}</span></div></button>
        <button onClick={() => setKpiFilter('MOTOCICLETA')} className={`bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 text-left transition hover:scale-[1.02] ${kpiFilter === 'MOTOCICLETA' ? 'border-orange-600 ring-2 ring-orange-200 dark:ring-orange-900' : 'border-orange-300'}`}><p className="text-gray-500 dark:text-gray-400 text-[10px] font-bold uppercase mb-1">Patrulhas Moto</p><div className="flex items-center"><Activity className="text-orange-600 mr-2" size={20}/><span className="text-xl font-bold dark:text-gray-100">{totalMoto}</span></div></button>
        <button onClick={() => setKpiFilter('A PÉ / FIXO')} className={`bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 text-left transition hover:scale-[1.02] ${kpiFilter === 'A PÉ / FIXO' ? 'border-teal-600 ring-2 ring-teal-200 dark:ring-teal-900' : 'border-teal-300'}`}><p className="text-gray-500 dark:text-gray-400 text-[10px] font-bold uppercase mb-1">A Pé/Fixo</p><div className="flex items-center"><MapPin className="text-teal-600 mr-2" size={20}/><span className="text-xl font-bold dark:text-gray-100">{totalAPe}</span></div></button>
        <button onClick={() => setKpiFilter('MUNICIPIOS')} className={`bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 text-left transition hover:scale-[1.02] ${kpiFilter === 'MUNICIPIOS' ? 'border-cyan-600 ring-2 ring-cyan-200 dark:ring-cyan-900' : 'border-cyan-300'}`}><p className="text-gray-500 dark:text-gray-400 text-[10px] font-bold uppercase mb-1">Municípios conectados</p><div className="flex items-center"><MapPin className="text-cyan-600 mr-2" size={20}/><span className="text-xl font-bold dark:text-gray-100">{municipiosAtivos.length}</span></div></button>
        <button onClick={() => setKpiFilter('DRSO')} className={`bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 text-left transition hover:scale-[1.02] ${kpiFilter === 'DRSO' ? 'border-fuchsia-600 ring-2 ring-fuchsia-200 dark:ring-fuchsia-900' : 'border-fuchsia-300'}`}><p className="text-gray-500 dark:text-gray-400 text-[10px] font-bold uppercase mb-1">DRSO</p><div className="flex items-center"><Briefcase className="text-fuchsia-600 mr-2" size={20}/><span className="text-xl font-bold dark:text-gray-100">{totalDrso}</span></div></button>
        <button onClick={() => setKpiFilter('ORDINARIO')} className={`bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 text-left transition hover:scale-[1.02] ${kpiFilter === 'ORDINARIO' ? 'border-emerald-600 ring-2 ring-emerald-200 dark:ring-emerald-900' : 'border-emerald-300'}`}><p className="text-gray-500 dark:text-gray-400 text-[10px] font-bold uppercase mb-1">ORDINÁRIO</p><div className="flex items-center"><ClipboardList className="text-emerald-600 mr-2" size={20}/><span className="text-xl font-bold dark:text-gray-100">{totalOrdinario}</span></div></button>
      </div>

      {municipiosResumo.length > 0 && (
        <div className="bg-cyan-50 dark:bg-gray-800 border border-cyan-200 dark:border-gray-700 rounded-xl p-3 md:p-4">
          <div className="flex items-center justify-between gap-3 mb-2">
            <p className="text-xs font-black uppercase tracking-wide text-cyan-900 dark:text-cyan-400">Mini-lista de municípios conectados</p>
            <span className="text-[11px] font-bold text-cyan-700 dark:text-cyan-400">{municipiosResumo.length} município(s)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {municipiosResumo.map(item => (
              <span key={item.municipio} className="inline-flex items-center rounded-full border border-cyan-300 dark:border-cyan-700 bg-white dark:bg-gray-700 px-3 py-1 text-[11px] md:text-xs font-bold text-cyan-900 dark:text-cyan-300 shadow-sm">
                {item.municipio} ({item.quantidade})
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 flex flex-wrap gap-4 items-end">
        {timelineMode === 'history' && (
          <>
            <div><label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Dia histórico</label><input type="date" className="p-2 border border-gray-300 dark:border-gray-600 rounded text-sm w-full bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={historyDate} onChange={e => setHistoryDate(e.target.value)} /></div>
            <div><label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Horário</label><input type="time" className="p-2 border border-gray-300 dark:border-gray-600 rounded text-sm w-full bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={historyTime} onChange={e => setHistoryTime(e.target.value)} /></div>
          </>
        )}
        <div><label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Modalidade</label><select className="p-2 border border-gray-300 dark:border-gray-600 rounded text-sm w-full uppercase bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={filterModalidade} onChange={e => { setFilterModalidade(e.target.value); setKpiFilter('all'); }}><option value="">Todas</option>{MODALIDADES.map(m => <option key={m} value={m}>{m}</option>)}</select></div>
        <div><label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">OPM</label><select className="p-2 border border-gray-300 dark:border-gray-600 rounded text-sm w-full uppercase bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={filterOpm} onChange={e => { setFilterOpm(e.target.value); setKpiFilter('all'); }}><option value="">Todas as OPMs</option>{OPMS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
        <div className="flex-1 min-w-[200px]"><label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Buscar (PM, VTR, Área)</label><input type="text" placeholder="Digite para buscar..." className="p-2 border border-gray-300 dark:border-gray-600 rounded text-sm w-full uppercase bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={filterBusca} onChange={e => setFilterBusca(e.target.value)} /></div>
      </div>

      {viewMode === 'table' ? (
        <>
          <div className="md:hidden text-[11px] text-gray-500 dark:text-gray-400 font-semibold bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2">Deslize a tabela horizontalmente para visualizar todas as colunas.</div>
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-x-auto">
            <table className="min-w-[1100px] md:min-w-full text-xs md:text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-400 uppercase text-[11px]">
                <tr>
                  <th className="px-3 py-3 text-left">Data</th>
                  <th className="px-3 py-3 text-left">Horário</th>
                  <th className="px-3 py-3 text-left">Município</th>
                  <th className="px-3 py-3 text-left">Tipo</th>
                  <th className="px-3 py-3 text-left">Modalidade</th>
                  <th className="px-3 py-3 text-left">Prefixo(s)</th>
                  <th className="px-3 py-3 text-left">Área</th>
                  <th className="px-3 py-3 text-left">Equipe</th>
                  <th className="px-3 py-3 text-center">Efetivo empregado</th>
                  <th className="px-3 py-3 text-center">Contato CMDE</th>
                  <th className="px-3 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredEquipes.map(c => {
                  const cmdeInfo = getCmdeInfo(c);
                  return (
                  <tr key={c.id} className="border-t border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-3 py-3 whitespace-nowrap dark:text-gray-300">{c.date ? new Date(c.date).toLocaleDateString() : '--'}</td>
                    <td className="px-3 py-3 whitespace-nowrap dark:text-gray-300">{c.horaInicial || '--'} - {c.horaFinal || '--'}</td>
                    <td className="px-3 py-3 dark:text-gray-300">{inferMunicipioServico(c)}</td>
                    <td className="px-3 py-3 dark:text-gray-300">{c.tipoServico || '--'}</td>
                    <td className="px-3 py-3 dark:text-gray-300">{c.modalidade || '--'}</td>
                    <td className="px-3 py-3 font-bold text-[#004b23] dark:text-gray-100">{getServiceDisplayLabel(c)}</td>
                    <td className="px-3 py-3 dark:text-gray-300">{c.areaAtuacao || '--'}</td>
                    <td className="px-3 py-3"><div className="space-y-1">{(c.pmsAtuais || []).map((eq, idx) => <p key={idx} className="text-xs text-gray-700 dark:text-gray-400 truncate"><span className="font-bold">{eq.funcao === 'CMDE DA EQUIPE' ? 'CMDE' : eq.funcao}:</span> {eq.posto} {eq.nome}</p>)}</div></td>
                    <td className="px-3 py-3 text-center font-black text-lg text-[#004b23] dark:text-gray-100">{getServicePmCount(c)}</td>
                    <td className="px-3 py-3 text-center">
                      {cmdeInfo && cmdeInfo.telefone ? (
                        <div className="flex justify-center gap-2">
                          <a href={`https://wa.me/55${cmdeInfo.telefone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900 p-1.5 rounded transition" title={`WhatsApp: ${cmdeInfo.posto} ${cmdeInfo.nome}`}><MessageCircle size={16} /></a>
                          <a href={`tel:+55${cmdeInfo.telefone.replace(/\D/g, '')}`} className="text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900 p-1.5 rounded transition" title={`Ligar: ${cmdeInfo.posto} ${cmdeInfo.nome}`}><Phone size={16} /></a>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400 dark:text-gray-500">Sem tel.</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right"><div className="flex justify-end gap-2"><button onClick={() => setViewService(c)} className="text-xs flex items-center bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 px-3 py-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-600 shadow-sm font-semibold dark:text-gray-100"><Eye size={13} className="mr-1"/>Ver</button>{podeBaixarEquipe && <button onClick={() => setSelectedEquipe(c)} className="text-xs flex items-center bg-red-600 dark:bg-red-700 text-white px-3 py-1.5 rounded hover:bg-red-700 dark:hover:bg-red-600 shadow-sm font-semibold"><UserMinus size={13} className="mr-1"/>Baixar</button>}</div></td>
                  </tr>
                );
                })}
                {filteredEquipes.length === 0 && <tr><td colSpan="11" className="p-8 text-center text-gray-500 dark:text-gray-400">Nenhuma equipe encontrada para este filtro.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredEquipes.map(c => {
            const cmdeInfo = getCmdeInfo(c);
            return (
            <div key={c.id} className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 space-y-3">
              <div className="flex justify-between gap-3 items-start"><div><span className="inline-flex items-center rounded-full bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-200 text-[11px] px-3 py-1 font-bold uppercase">{timelineMode === 'history' ? 'Histórico' : 'Em serviço'}</span><h3 className="text-lg font-black text-[#004b23] dark:text-gray-100 mt-2">{getServiceDisplayLabel(c)}</h3><p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{c.modalidade} • {c.tipoServico || '--'} • {inferMunicipioServico(c)}</p></div><div className="text-right text-xs text-gray-500 dark:text-gray-400"><p>{c.date ? new Date(c.date).toLocaleDateString() : '--'}</p><p>{c.horaInicial || '--'} - {c.horaFinal || '--'}</p></div></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm"><div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-3"><p className="text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">Área</p><p className="font-semibold text-gray-800 dark:text-gray-200">{c.areaAtuacao || '--'}</p></div><div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-3"><p className="text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400">Efetivo empregado</p><p className="font-black text-[#004b23] dark:text-gray-100 text-xl">{getServicePmCount(c)}</p></div></div>
              <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-3 bg-white dark:bg-gray-700"><p className="text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400 mb-2">Equipe atual</p><div className="space-y-1">{(c.pmsAtuais || []).map((eq, idx) => <p key={idx} className="text-sm text-gray-700 dark:text-gray-300"><span className="font-bold">{eq.funcao}:</span> {eq.posto} {eq.nome} ({eq.matricula})</p>)}</div></div>
              {cmdeInfo && cmdeInfo.telefone && (
                <div className="border border-green-200 dark:border-green-900 rounded-xl p-3 bg-green-50 dark:bg-green-900"><p className="text-[10px] font-bold uppercase text-green-700 dark:text-green-300 mb-2">Contato CMDE</p><p className="text-sm font-bold text-green-900 dark:text-green-200 mb-2">{cmdeInfo.posto} {cmdeInfo.nome}</p><div className="flex gap-2"><a href={`https://wa.me/55${cmdeInfo.telefone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-2 bg-green-600 dark:bg-green-700 hover:bg-green-700 dark:hover:bg-green-600 text-white text-xs font-bold py-2 rounded transition"><MessageCircle size={14}/>WhatsApp</a><a href={`tel:+55${cmdeInfo.telefone.replace(/\D/g, '')}`} className="flex-1 flex items-center justify-center gap-2 bg-blue-600 dark:bg-blue-700 hover:bg-blue-700 dark:hover:bg-blue-600 text-white text-xs font-bold py-2 rounded transition"><Phone size={14}/>Ligar</a></div></div>
              )}
              {(c.auditoriaLinhas || []).length > 0 && <div className="border border-amber-200 dark:border-amber-900 rounded-xl p-3 bg-amber-50 dark:bg-amber-900"><p className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300 mb-2">Auditoria</p><div className="space-y-1">{(c.auditoriaLinhas || []).map((linha, idx) => <p key={idx} className="text-xs text-amber-900 dark:text-amber-200">• {linha}</p>)}</div></div>}
              <div className="flex flex-wrap justify-end gap-2"><button onClick={() => setViewService(c)} className="text-xs flex items-center bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 px-3 py-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-600 shadow-sm font-semibold dark:text-gray-100"><Eye size={13} className="mr-1"/>Ver</button>{podeBaixarEquipe && <button onClick={() => setSelectedEquipe(c)} className="text-xs flex items-center bg-red-600 dark:bg-red-700 text-white px-3 py-1.5 rounded hover:bg-red-700 dark:hover:bg-red-600 shadow-sm font-semibold"><UserMinus size={13} className="mr-1"/>Baixar</button>}</div>
            </div>
            );
          })}
          {filteredEquipes.length === 0 && <div className="col-span-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-8 text-center text-gray-500 dark:text-gray-400">Nenhuma equipe encontrada para este filtro.</div>}
        </div>
      )}

      {selectedEquipe && podeBaixarEquipe && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3"><div><h3 className="text-lg font-black text-red-700 dark:text-red-400">Baixar equipe</h3><p className="text-sm text-gray-500 dark:text-gray-400">Informe o motivo da baixa operacional desta equipe.</p></div><button type="button" onClick={() => { setSelectedEquipe(null); setMotivoBaixa(''); }} className="text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white"><XCircle size={22} /></button></div>
            <div className="bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-800 rounded-xl p-3"><p className="text-sm font-bold text-red-900 dark:text-red-200">Equipe: {getServiceDisplayLabel(selectedEquipe)}</p><div className="space-y-1 mt-2">{(selectedEquipe.pmsAtuais || []).map((pm, idx) => <p key={idx} className="text-sm text-red-900 dark:text-red-200 font-semibold">{pm.funcao}: {pm.posto} {pm.nome} ({pm.matricula})</p>)}</div></div>
            <textarea rows={4} className="w-full border border-gray-300 dark:border-gray-600 rounded-xl p-3 text-sm uppercase bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" placeholder="Ex.: Retorno ao quartel, apoio emergencial, fim do reforço..." value={motivoBaixa} onChange={e => setMotivoBaixa(e.target.value.toUpperCase())} />
            <div className="flex justify-end gap-2"><button type="button" onClick={() => { setSelectedEquipe(null); setMotivoBaixa(''); }} className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 font-bold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">Cancelar</button><button type="button" disabled={savingBaixa} onClick={confirmarBaixa} className="px-4 py-2 rounded-lg bg-red-600 dark:bg-red-700 text-white font-bold hover:bg-red-700 dark:hover:bg-red-600 disabled:opacity-50">{savingBaixa ? 'Salvando...' : 'Confirmar baixa'}</button></div>
          </div>
        </div>
      )}

    </div>
  );
}
