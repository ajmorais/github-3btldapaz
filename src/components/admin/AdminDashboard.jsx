import React, { useState, useMemo } from 'react';
import { Car, Bike, CheckCircle, AlertTriangle, Printer, ArrowUp, ArrowDown } from 'lucide-react';
import { getTodayFortalezaStr } from '../../utils/dateUtils';
import { enrichActiveServicesWithAudit, buildCurrentFleetConnections } from '../../utils/serviceUtils';
import { isServiceActive } from '../../rules/serviceRules';

export default function AdminDashboard({ servicos, viaturas, setPrintLayout, setViewService }) {
  const [filterDate, setFilterDate] = useState(getTodayFortalezaStr());
  const [activeKpiFilter, setActiveKpiFilter] = useState('all');
  const [sortKey, setSortKey] = useState('prefixo');
  const [sortOrder, setSortOrder] = useState('asc');

  const servicosDoDia = (servicos || []).filter(c => c?.date?.startsWith(filterDate));

  const servicosEmTempoReal = useMemo(() => {
    return enrichActiveServicesWithAudit(servicos || []);
  }, [servicos]);

  const connectedMap = useMemo(() => {
    return buildCurrentFleetConnections(servicosEmTempoReal);
  }, [servicosEmTempoReal]);

  const frotaStatus = (viaturas || []).map(v => {
    const connectedService = connectedMap.get(v.id) || null;
    const isConnected = !!connectedService;
    return {
      ...v,
      status: v.condicao === 'Inoperante' ? 'Inoperante' : (isConnected ? 'Conectada' : 'Desconectada'),
      serviceRef: connectedService
    };
  });

  const viaturasBaixadas = frotaStatus.filter(v => v?.status === 'Inoperante').length;
  const viaturasOperantes = frotaStatus.filter(v => v?.status === 'Conectada').length;
  const viaturasParadas = frotaStatus.filter(v => v?.status === 'Desconectada').length;
  const totalFrota = frotaStatus.length;
  const percentageConnected = totalFrota > 0 ? Math.round((viaturasOperantes / totalFrota) * 100) : 0;

  // Contadores por tipo de veículo
  const operantesCarros = frotaStatus.filter(v => v?.status === 'Conectada' && v.tipoVeiculo === 'MOTO').length === 0 ?
    frotaStatus.filter(v => v?.status === 'Conectada' && (!v.tipoVeiculo || v.tipoVeiculo !== 'MOTO')).length :
    frotaStatus.filter(v => v?.status === 'Conectada' && (!v.tipoVeiculo || v.tipoVeiculo !== 'MOTO')).length;

  const operantesMotos = frotaStatus.filter(v => v?.status === 'Conectada' && v.tipoVeiculo === 'MOTO').length;

  const desconectadasCarros = frotaStatus.filter(v => v?.status === 'Desconectada' && (!v.tipoVeiculo || v.tipoVeiculo !== 'MOTO')).length;
  const desconectadasMotos = frotaStatus.filter(v => v?.status === 'Desconectada' && v.tipoVeiculo === 'MOTO').length;

  const baixadasCarros = frotaStatus.filter(v => v?.status === 'Inoperante' && (!v.tipoVeiculo || v.tipoVeiculo !== 'MOTO')).length;
  const baixadasMotos = frotaStatus.filter(v => v?.status === 'Inoperante' && v.tipoVeiculo === 'MOTO').length;

  let displayedFrota = [...frotaStatus];
  if (activeKpiFilter === 'operantes') displayedFrota = displayedFrota.filter(v => v.status === 'Conectada');
  if (activeKpiFilter === 'desconectadas') displayedFrota = displayedFrota.filter(v => v.status === 'Desconectada');
  if (activeKpiFilter === 'baixadas') displayedFrota = displayedFrota.filter(v => v.status === 'Inoperante');

  const sortedFrota = [...displayedFrota].sort((a, b) => {
    let valA = a[sortKey] || '';
    let valB = b[sortKey] || '';

    if (sortKey === 'status') {
      const weight = { 'Conectada': 1, 'Desconectada': 2, 'Inoperante': 3 };
      valA = weight[a.status] || 4;
      valB = weight[b.status] || 4;
    }

    if (sortKey === 'opm') {
      valA = String(a.opmOrigem || '').toUpperCase();
      valB = String(b.opmOrigem || '').toUpperCase();
    }

    if (sortKey === 'prefixo') {
      valA = String(a.prefixo || '').toUpperCase();
      valB = String(b.prefixo || '').toUpperCase();
    }

    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  const filteredForTable = servicosDoDia.filter(c => {
    if (activeKpiFilter === 'operantes' && !isServiceActive(c)) return false;
    if (activeKpiFilter === 'baixadas' && c?.equipeBaixada !== true) return false;
    return true;
  });

  const handlePrintPanorama = () => {
    setPrintLayout({
      type: 'panorama',
      data: filteredForTable,
      frotaData: frotaStatus,
      filters: { vtr: 'Todas', date: filterDate }
    });
  };

  const toggleSort = (key) => {
    if (sortKey === key) setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortOrder('asc'); }
  };

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:justify-between md:items-center">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-gray-100">Panorama Gerencial</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Cards em tempo real. Tabela e impressão conforme a data selecionada.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input type="date" className="p-2 border rounded-lg bg-white dark:bg-gray-800 shadow-sm font-bold text-[#004b23] dark:text-gray-100 border-gray-300 dark:border-gray-600" value={filterDate} onChange={e => setFilterDate(e.target.value)} />
          <button onClick={handlePrintPanorama} className="bg-gray-800 dark:bg-gray-700 text-white px-4 py-2 rounded-lg flex items-center justify-center space-x-2 hover:bg-gray-700 dark:hover:bg-gray-600 shadow-sm font-bold text-sm">
            <Printer size={18} /> <span>Imprimir Resumo</span>
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex justify-between text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
          <span>Taxa de Ocupação da Frota Diária</span>
          <span>{percentageConnected}% Operando</span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4 overflow-hidden flex">
          <div className="bg-green-500 h-4 transition-all duration-1000" style={{ width: `${percentageConnected}%` }}></div>
          <div className="bg-red-500 h-4 transition-all duration-1000" style={{ width: `${totalFrota > 0 ? (viaturasBaixadas/totalFrota)*100 : 0}%` }}></div>
        </div>
        <div className="flex flex-wrap gap-3 justify-between text-xs text-gray-500 dark:text-gray-400 mt-2">
          <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-green-500 mr-1"></span> Operantes ({viaturasOperantes})</span>
          <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-gray-300 mr-1"></span> Desconectadas ({viaturasParadas})</span>
          <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-red-500 mr-1"></span> Baixadas ({viaturasBaixadas})</span>
        </div>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4">
        <button onClick={() => setActiveKpiFilter('all')} className={`bg-white dark:bg-gray-800 p-4 md:p-5 rounded-xl shadow-sm border-l-4 flex flex-col justify-center text-left transition hover:scale-[1.02] ${activeKpiFilter === 'all' ? 'border-blue-600 ring-2 ring-blue-200 dark:ring-blue-900' : 'border-blue-300'}`}>
          <p className="text-gray-500 dark:text-gray-400 text-xs font-bold uppercase mb-1">Total da Frota</p>
          <div className="flex items-center"><Car className="text-blue-600 mr-2"/><span className="text-2xl font-bold dark:text-gray-100">{totalFrota}</span></div>
        </button>
        <button onClick={() => setActiveKpiFilter('operantes')} className={`bg-white dark:bg-gray-800 p-4 md:p-5 rounded-xl shadow-sm border-l-4 flex flex-col justify-center text-left transition hover:scale-[1.02] ${activeKpiFilter === 'operantes' ? 'border-green-600 ring-2 ring-green-200 dark:ring-green-900' : 'border-green-300'}`}>
          <p className="text-gray-500 dark:text-gray-400 text-xs font-bold uppercase mb-2">Viaturas Operando</p>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1"><Car className="text-green-600" size={20}/><span className="text-lg font-bold text-green-700 dark:text-green-400">{operantesCarros}</span></div>
              <div className="flex items-center gap-1"><Bike className="text-green-600" size={20}/><span className="text-lg font-bold text-green-700 dark:text-green-400">{operantesMotos}</span></div>
            </div>
            <CheckCircle className="text-green-400" size={24}/>
          </div>
          <p className="text-[10px] text-green-600 dark:text-green-400 mt-2">{viaturasOperantes} Total • Conectadas Atualmente</p>
        </button>
        <button onClick={() => setActiveKpiFilter('desconectadas')} className={`bg-white dark:bg-gray-800 p-4 md:p-5 rounded-xl shadow-sm border-l-4 flex flex-col justify-center text-left transition hover:scale-[1.02] ${activeKpiFilter === 'desconectadas' ? 'border-gray-600 ring-2 ring-gray-200 dark:ring-gray-700' : 'border-gray-300'}`}>
          <p className="text-gray-500 dark:text-gray-400 text-xs font-bold uppercase mb-2">VTRs Desconectadas</p>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1"><Car className="text-gray-500" size={20}/><span className="text-lg font-bold text-gray-700 dark:text-gray-300">{desconectadasCarros}</span></div>
              <div className="flex items-center gap-1"><Bike className="text-gray-500" size={20}/><span className="text-lg font-bold text-gray-700 dark:text-gray-300">{desconectadasMotos}</span></div>
            </div>
            <AlertTriangle className="text-gray-300" size={24}/>
          </div>
          <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-2">{viaturasParadas} Total • Livres no Batalhão</p>
        </button>
        <button onClick={() => setActiveKpiFilter('baixadas')} className={`bg-white dark:bg-gray-800 p-4 md:p-5 rounded-xl shadow-sm border-l-4 flex flex-col justify-center text-left transition hover:scale-[1.02] ${activeKpiFilter === 'baixadas' ? 'border-red-600 ring-2 ring-red-200 dark:ring-red-900' : 'border-red-300'}`}>
          <p className="text-gray-500 dark:text-gray-400 text-xs font-bold uppercase mb-2">Viaturas Baixadas</p>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1"><Car className="text-red-500" size={20}/><span className="text-lg font-bold text-red-700 dark:text-red-400">{baixadasCarros}</span></div>
              <div className="flex items-center gap-1"><Bike className="text-red-500" size={20}/><span className="text-lg font-bold text-red-700 dark:text-red-400">{baixadasMotos}</span></div>
            </div>
            <AlertTriangle className="text-red-300" size={24}/>
          </div>
          <p className="text-[10px] text-red-600 dark:text-red-400 mt-2">{viaturasBaixadas} Total • Inoperantes / Manutenção</p>
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden flex flex-col">
        <div className="bg-gray-100 dark:bg-gray-700 p-4 border-b border-gray-200 dark:border-gray-600 flex flex-col md:flex-row gap-2 md:justify-between md:items-center">
          <span className="font-bold text-gray-700 dark:text-gray-300">Listagem de Veículos ({sortedFrota.length})</span>
          <div className="flex flex-wrap gap-2 text-xs">
            <button onClick={() => toggleSort('prefixo')} className="flex items-center text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white font-bold px-2 py-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded shadow-sm">
              Prefixo {sortKey==='prefixo' && (sortOrder==='asc'?<ArrowUp size={12}/>:<ArrowDown size={12}/>)}
            </button>
            <button
              onClick={() => {
                if (sortKey === 'opm') setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
                else { setSortKey('opm'); setSortOrder('asc'); }
              }}
              className={`px-4 py-2 rounded-lg border font-bold text-sm transition ${sortKey === 'opm' ? 'bg-[#004b23] text-white border-[#004b23]' : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
            >
              OPM {sortKey === 'opm' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
            </button>
            <button onClick={() => toggleSort('status')} className="flex items-center text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white font-bold px-2 py-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded shadow-sm">
              Status {sortKey==='status' && (sortOrder==='asc'?<ArrowUp size={12}/>:<ArrowDown size={12}/>)}
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left border-collapse text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-400 uppercase text-[10px] border-b border-gray-200 dark:border-gray-600">
              <tr>
                <th className="p-3 border-b border-gray-200 dark:border-gray-600">Veículo</th>
                <th className="p-3 border-b border-gray-200 dark:border-gray-600">Modelo / Placa</th>
                <th className="p-3 border-b border-gray-200 dark:border-gray-600">Status</th>
                <th className="p-3 border-b border-gray-200 dark:border-gray-600">Vinculação Ativa (Serviço)</th>
                <th className="p-3 border-b border-gray-200 dark:border-gray-600">Nº do HT</th>
              </tr>
            </thead>
            <tbody>
              {sortedFrota.map(v => (
                <tr key={v.id} className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="p-3 font-bold text-[#004b23] dark:text-gray-100">{v.prefixo} <span className="text-[9px] text-gray-400 dark:text-gray-500 font-normal ml-1 border rounded px-1">{v.tipoVeiculo || 'CARRO'}</span></td>
                  <td className="p-3 text-xs text-gray-600 dark:text-gray-400">{v.modelo || 'S/M'} - {v.placa || 'S/P'}<div className="text-[9px] text-blue-600 dark:text-blue-400 font-bold uppercase mt-0.5">{v.opmOrigem || '3ºBPM'}</div></td>
                  <td className="p-3">
                    {v.status === 'Conectada' && <span className="bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-200 text-[10px] px-2 py-1 rounded-full font-bold flex items-center w-max"><span className="w-2 h-2 bg-green-500 rounded-full mr-1 animate-pulse"></span> Ativa</span>}
                    {v.status === 'Desconectada' && <span className="bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 text-[10px] px-2 py-1 rounded-full font-bold flex items-center w-max"><span className="w-2 h-2 bg-gray-400 rounded-full mr-1"></span> Desconectada</span>}
                    {v.status === 'Inoperante' && <span className="bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-200 text-[10px] px-2 py-1 rounded-full font-bold flex items-center w-max"><AlertTriangle size={10} className="mr-1" /> Baixada</span>}
                  </td>
                  <td className="p-3">
                    {v.status === 'Conectada' ? (
                      <div><p className="font-bold text-xs dark:text-gray-100">{v.serviceRef?.equipe?.[0]?.posto} {v.serviceRef?.equipe?.[0]?.nome}</p><p className="text-[10px] text-gray-500 dark:text-gray-400">Área: {v.serviceRef?.areaAtuacao}</p></div>
                    ) : v.status === 'Inoperante' ? (
                      <span className="text-xs text-red-500 dark:text-red-400 font-bold">{v.localInoperante}</span>
                    ) : (
                      <span className="text-xs text-gray-400 dark:text-gray-500 italic">Disponível no Batalhão</span>
                    )}
                  </td>
                  <td className="p-3 text-xs font-bold text-indigo-700 dark:text-indigo-400">{v.serviceRef?.ht || '--'}</td>
                </tr>
              ))}
              {sortedFrota.length === 0 && <tr><td colSpan="5" className="p-8 text-center text-gray-500 dark:text-gray-400">Nenhum veículo neste filtro.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
