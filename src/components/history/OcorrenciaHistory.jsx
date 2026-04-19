import React, { useState, useMemo } from 'react';
import { Printer, Download, Eye, Trash2, ClipboardList, Crosshair, AlertTriangle, Users, Gavel } from 'lucide-react';
import { parseCoordinates } from '../../utils/geoUtils';
import GeoOccurrenceAnalytics from '../geo/GeoOccurrenceAnalytics';


export default function OcorrenciaHistory({ ocorrencias, setPrintLayout, setViewOcorrencia, isGestor, isDev, onDelete }) {
  const [filterDataIni, setFilterDataIni] = useState('');
  const [filterDataFim, setFilterDataFim] = useState('');
  const [filterNatureza, setFilterNatureza] = useState('');
  const [filterPolicial, setFilterPolicial] = useState('');
  const [kpiFilter, setKpiFilter] = useState('all');
  const [showGeoMap, setShowGeoMap] = useState(true);

  const baseFilteredOcs = (ocorrencias || []).filter(c => {
    if (filterDataIni && c.dataOcorrencia < filterDataIni) return false;
    if (filterDataFim && c.dataOcorrencia > filterDataFim) return false;
    if (filterNatureza && !(c.natureza || '').includes(filterNatureza)) return false;
    if (filterPolicial) {
       const hasPM = c.equipe?.some(eq => eq.matricula.includes(filterPolicial) || (eq.nome||'').toUpperCase().includes(filterPolicial));
       if (!hasPM) return false;
    }
    return true;
  });

  const totalCVLI = baseFilteredOcs.filter(c => (c.natureza || '').includes('CVLI')).length;
  const totalCVP = baseFilteredOcs.filter(c => (c.natureza || '').includes('CVP')).length;
  const totalArmas = baseFilteredOcs.filter(c => c.armas && c.armas.length > 3).length;
  const totalDrogas = baseFilteredOcs.filter(c => c.entorpecentes && c.entorpecentes.length > 3).length;
  const totalProcedimentos = baseFilteredOcs.filter(c => c.procedimento !== 'OUTROS' && c.procedimento !== '').length;
  const totalPrisoes = baseFilteredOcs.filter(c => c.situacaoConduzido === 'PRESO / APREENDIDO').length;

  const filteredOcs = baseFilteredOcs.filter(c => {
    if (kpiFilter === 'cvli' && !(c.natureza || '').includes('CVLI')) return false;
    if (kpiFilter === 'cvp' && !(c.natureza || '').includes('CVP')) return false;
    if (kpiFilter === 'armas' && !(c.armas && c.armas.length > 3)) return false;
    if (kpiFilter === 'drogas' && !(c.entorpecentes && c.entorpecentes.length > 3)) return false;
    if (kpiFilter === 'prisoes' && c.situacaoConduzido !== 'PRESO / APREENDIDO') return false;
    if (kpiFilter === 'procedimentos' && (c.procedimento === 'OUTROS' || c.procedimento === '')) return false;
    return true;
  });

  const ocorrenciasGeorreferenciadas = useMemo(() => {
    return filteredOcs.filter(item => item?.coordenadasGeograficas || parseCoordinates(item?.coordenadas));
  }, [filteredOcs]);

  const duracaoPorNatureza = useMemo(() => {
    return Object.entries(
      filteredOcs.reduce((acc, item) => {
        const natureza = item.natureza || 'SEM NATUREZA';
        const minutos = Number(item.duracaoOcorrenciaMinutos);
        if (!Number.isFinite(minutos) || minutos <= 0) return acc;
        if (!acc[natureza]) acc[natureza] = { totalMinutos: 0, totalOcorrencias: 0 };
        acc[natureza].totalMinutos += minutos;
        acc[natureza].totalOcorrencias += 1;
        return acc;
      }, {})
    ).map(([natureza, dados]) => ({
      natureza,
      totalOcorrencias: dados.totalOcorrencias,
      mediaMinutos: Math.round(dados.totalMinutos / dados.totalOcorrencias),
      mediaLabel: `${Math.floor((dados.totalMinutos / dados.totalOcorrencias) / 60)}h${String(Math.round((dados.totalMinutos / dados.totalOcorrencias) % 60)).padStart(2, '0')}min`
    })).sort((a, b) => b.mediaMinutos - a.mediaMinutos).slice(0, 8);
  }, [filteredOcs]);

  const ocorrenciaMaisRapida = useMemo(() => duracaoPorNatureza.slice().sort((a, b) => a.mediaMinutos - b.mediaMinutos)[0] || null, [duracaoPorNatureza]);
  const ocorrenciaMaisLenta = useMemo(() => duracaoPorNatureza[0] || null, [duracaoPorNatureza]);

  const exportCSV = () => {
    const headers = [
      'ID', '01-Data', '02-HoraIni', '03-HoraFim', '03A-DuracaoMin', '03B-DuracaoLabel', '04-Turno', 'Supervisor', 'MIKE DA OCORRÊNCIA', 'OPM', 'Area Atuacao', '05-Local', '06-Coordenadas', 'Latitude', 'Longitude', '07-Municipio',
      '08-Policiamento', '09-VTR', '10-HT', 'Equipe Completa (Posto-Nome-Mat)', '15-Apoio', '16-Natureza', '17-Narrativa',
      '18-Material', '19-Veiculos', '20-Armas', '21-Drogas', '22-Valores', '23-Envolvidos', '24-Suspeitos',
      '25-Procedimento', '26-Capitulacao', '27-SitConduzido', '28-Delegado', '29-Escrivao', '30-Comentarios'
    ];

    const rows = filteredOcs.map(c => {
      const equipeStr = c.equipe?.map(e => `${e.funcao}: ${e.posto} ${e.nome} (${e.matricula})`).join(' | ');
      const geo = c.coordenadasGeograficas || parseCoordinates(c.coordenadas);
      const fields = [
        c.id, c.dataOcorrencia, c.horaInicial, c.horaFinal, c.duracaoOcorrenciaMinutos ?? '', c.duracaoOcorrenciaLabel ?? '', c.turno, c.supervisor, c.mikeOcorrencia, c.opm, c.areaAtuacao, c.local, c.coordenadas, geo?.lat ?? '', geo?.lng ?? '', c.municipio,
        c.tipoPoliciamento, c.prefixo, c.ht, equipeStr, c.apoio, c.natureza, c.narrativa,
        c.materialApresentado, c.veiculos, c.armas, c.entorpecentes, c.valores, c.envolvidos, c.suspeitos,
        c.procedimento, c.capitulacao, c.situacaoConduzido, c.delegado, c.escrivao, c.comentarios
      ];
      return fields.map(f => `"${String(f ?? '').replace(/"/g, '""')}"`).join(';');
    });

    const csvContent = "\uFEFF" + [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Produtividade_Ocorrencias.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintResumo = () => {
    setPrintLayout({
      type: 'resumo_ocorrencias',
      data: filteredOcs,
      filters: {
        dataIni: filterDataIni,
        dataFim: filterDataFim
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:justify-between md:items-end space-y-4 md:space-y-0">
        <div>
          <h2 className="text-2xl font-bold text-indigo-900">{isGestor ? 'Gestão de Produtividade' : 'Minha Produtividade'}</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Histórico de Ocorrências Policiais Registradas.</p>
        </div>
        <div className="flex items-end space-x-2">
          <button onClick={handlePrintResumo} className="bg-gray-800 text-white px-3 py-2 rounded-lg flex items-center shadow-sm text-xs font-bold h-[38px] hover:bg-gray-700">
            <Printer size={16} className="mr-1" /> Imprimir Resumo
          </button>
          <button onClick={exportCSV} className="bg-indigo-900 text-white px-3 py-2 rounded-lg flex items-center shadow-sm text-xs font-bold h-[38px] hover:bg-indigo-800">
            <Download size={16} className="mr-1" /> Exportar Dados
          </button>
        </div>
      </div>

      {isGestor && (
        <div className="space-y-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button onClick={() => setKpiFilter('cvli')} className={`bg-white dark:bg-gray-800 p-5 rounded-xl shadow-sm border-l-4 flex justify-between items-center transition hover:scale-105 ${kpiFilter === 'cvli' ? 'border-red-700 ring-2 ring-red-200' : 'border-red-400'}`}>
              <div className="text-left">
                <p className="text-gray-500 dark:text-gray-400 text-[11px] font-bold uppercase mb-1">Indicador Macro</p>
                <h3 className="font-bold text-red-700 text-lg">CVLI <span className="text-xs font-normal text-gray-600 dark:text-gray-400 block">Crimes Violentos Letais Intencionais</span></h3>
              </div>
              <span className="text-4xl font-black text-red-700">{totalCVLI}</span>
            </button>
            <button onClick={() => setKpiFilter('cvp')} className={`bg-white dark:bg-gray-800 p-5 rounded-xl shadow-sm border-l-4 flex justify-between items-center transition hover:scale-105 ${kpiFilter === 'cvp' ? 'border-orange-600 ring-2 ring-orange-200' : 'border-orange-300'}`}>
              <div className="text-left">
                <p className="text-gray-500 dark:text-gray-400 text-[11px] font-bold uppercase mb-1">Indicador Macro</p>
                <h3 className="font-bold text-orange-600 text-lg">CVP <span className="text-xs font-normal text-gray-600 dark:text-gray-400 block">Crimes Contra o Patrimônio</span></h3>
              </div>
              <span className="text-4xl font-black text-orange-600">{totalCVP}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <button onClick={() => setKpiFilter('all')} className={`bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 flex flex-col justify-center text-left transition hover:scale-105 ${kpiFilter === 'all' ? 'border-indigo-600 ring-2 ring-indigo-200' : 'border-indigo-300'}`}>
              <p className="text-gray-500 dark:text-gray-400 text-[10px] font-bold uppercase mb-1">Total Ocorrências</p>
              <div className="flex items-center"><ClipboardList className="text-indigo-600 mr-2" size={20}/><span className="text-2xl font-bold">{baseFilteredOcs.length}</span></div>
            </button>
            <button onClick={() => setKpiFilter('armas')} className={`bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 flex flex-col justify-center text-left transition hover:scale-105 ${kpiFilter === 'armas' ? 'border-orange-500 ring-2 ring-orange-200' : 'border-orange-300'}`}>
              <p className="text-gray-500 dark:text-gray-400 text-[10px] font-bold uppercase mb-1">Apreensão de Armas</p>
              <div className="flex items-center"><Crosshair className="text-orange-500 mr-2" size={20}/><span className="text-2xl font-bold">{totalArmas}</span></div>
              <p className="text-[9px] text-gray-400 mt-1">Ocorrências com armas</p>
            </button>
            <button onClick={() => setKpiFilter('drogas')} className={`bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 flex flex-col justify-center text-left transition hover:scale-105 ${kpiFilter === 'drogas' ? 'border-red-500 ring-2 ring-red-200' : 'border-red-300'}`}>
              <p className="text-gray-500 dark:text-gray-400 text-[10px] font-bold uppercase mb-1">Apreensão Drogas</p>
              <div className="flex items-center"><AlertTriangle className="text-red-500 mr-2" size={20}/><span className="text-2xl font-bold">{totalDrogas}</span></div>
              <p className="text-[9px] text-gray-400 mt-1">Ocorrências com tráfico</p>
            </button>
            <button onClick={() => setKpiFilter('prisoes')} className={`bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 flex flex-col justify-center text-left transition hover:scale-105 ${kpiFilter === 'prisoes' ? 'border-gray-800 ring-2 ring-gray-400' : 'border-gray-300 dark:border-gray-600'}`}>
              <p className="text-gray-500 dark:text-gray-400 text-[10px] font-bold uppercase mb-1">Prisões / Conduções</p>
              <div className="flex items-center"><Users className="text-gray-800 dark:text-gray-100 mr-2" size={20}/><span className="text-2xl font-bold">{totalPrisoes}</span></div>
              <p className="text-[9px] text-gray-400 mt-1">Pessoas Presas</p>
            </button>
            <button onClick={() => setKpiFilter('procedimentos')} className={`bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-l-4 flex flex-col justify-center text-left transition hover:scale-105 ${kpiFilter === 'procedimentos' ? 'border-blue-600 ring-2 ring-blue-200' : 'border-blue-300'}`}>
              <p className="text-gray-500 dark:text-gray-400 text-[10px] font-bold uppercase mb-1">Procedimentos</p>
              <div className="flex items-center"><Gavel className="text-blue-600 mr-2" size={20}/><span className="text-2xl font-bold">{totalProcedimentos}</span></div>
              <p className="text-[9px] text-gray-400 mt-1">BO / TCO / APF</p>
            </button>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Data Inicial</label>
          <input type="date" className="p-2 border rounded text-sm w-full" value={filterDataIni} onChange={e => setFilterDataIni(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Data Final</label>
          <input type="date" className="p-2 border rounded text-sm w-full" value={filterDataFim} onChange={e => setFilterDataFim(e.target.value)} />
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Buscar Natureza</label>
          <input type="text" placeholder="Ex: TRÁFICO..." className="p-2 border rounded text-sm w-full uppercase" value={filterNatureza} onChange={e => setFilterNatureza(e.target.value.toUpperCase())} />
        </div>
        {isGestor && (
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Procurar PM</label>
            <input type="text" placeholder="Nome ou Matrícula..." className="p-2 border rounded text-sm w-full uppercase" value={filterPolicial} onChange={e => setFilterPolicial(e.target.value.toUpperCase())} />
          </div>
        )}
      </div>

      <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-indigo-900">Georreferenciamento das ocorrências</h3>
            <p className="text-sm text-indigo-700">Os pontos abaixo são alimentados em tempo real com base no campo de latitude/longitude informado no ROP.</p>
          </div>
          <button onClick={() => setShowGeoMap(prev => !prev)} className="bg-white dark:bg-gray-800 border border-indigo-300 text-indigo-900 px-4 py-2 rounded-lg text-sm font-bold shadow-sm hover:bg-indigo-100">
            {showGeoMap ? 'Ocultar mapa' : 'Mostrar mapa em tempo real'}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <div className="bg-white dark:bg-gray-800 border border-indigo-200 rounded-lg px-4 py-3">
            <span className="block text-[11px] uppercase font-bold text-indigo-700">Ocorrências filtradas</span>
            <strong className="text-2xl text-indigo-900">{filteredOcs.length}</strong>
          </div>
          <div className="bg-white dark:bg-gray-800 border border-indigo-200 rounded-lg px-4 py-3">
            <span className="block text-[11px] uppercase font-bold text-indigo-700">Ocorrências com coordenadas</span>
            <strong className="text-2xl text-indigo-900">{ocorrenciasGeorreferenciadas.length}</strong>
          </div>
        </div>

        {showGeoMap && <div className="mt-4"><GeoOccurrenceAnalytics ocorrencias={filteredOcs} /></div>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredOcs.map(c => {
           const cmde = c.equipe?.[0];
           const hasApreensao = (c.armas && c.armas.length > 2) || (c.entorpecentes && c.entorpecentes.length > 2);

           return (
             <div key={c.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden border-t-4 border-indigo-700 relative">
               <div className="p-5">
                 <div className="flex justify-between items-start mb-2">
                   <div className="w-2/3">
                     <h3 className="text-lg font-bold text-indigo-900 truncate" title={c.natureza}>{c.natureza}</h3>
                     <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase font-bold">{c.municipio} • {c.procedimento}</p>
                     {c.mikeOcorrencia && <p className="text-[10px] text-indigo-700 font-bold uppercase">Mike: {c.mikeOcorrencia}</p>}
                   </div>
                   <div className="text-right w-1/3">
                     <span className="text-xs text-gray-800 dark:text-gray-100 font-bold block">{c.dataOcorrencia ? c.dataOcorrencia.split('-').reverse().join('/') : '--'}</span>
                     <span className="text-[10px] text-gray-500 dark:text-gray-400">{c.horaInicial} • {c.duracaoOcorrenciaLabel || 'sem duração'}</span>
                   </div>
                 </div>

                 <div className="my-3 bg-gray-50 dark:bg-gray-700 p-2 rounded border border-gray-100 dark:border-gray-700">
                   <p className="text-gray-800 dark:text-gray-100 text-xs font-bold truncate">CMDE: {cmde?.posto} {cmde?.nome}</p>
                   <p className="text-gray-500 dark:text-gray-400 text-[10px] truncate" title={c.local}>Local: {c.local}</p>
                 </div>

                 {hasApreensao && <span className="text-[9px] bg-red-100 text-red-800 px-2 py-0.5 rounded font-bold uppercase inline-block mb-1 border border-red-200">Com Apreensões Relevantes</span>}
                 {(c.coordenadasGeograficas || parseCoordinates(c.coordenadas)) && <span className="text-[9px] bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded font-bold uppercase inline-block mb-1 ml-1 border border-indigo-200">Mapeada</span>}
               </div>
               <div className="bg-gray-50 dark:bg-gray-700 p-3 border-t flex justify-end space-x-2 items-center">
                  {isDev && (
                    <button onClick={() => { if(window.confirm('Apagar Ocorrência permanentemente?')) onDelete(c.id) }} className="text-red-500 hover:bg-red-100 p-1.5 rounded mr-auto" title="Apagar">
                      <Trash2 size={16}/>
                    </button>
                  )}
                  <button onClick={() => setViewOcorrencia(c)} className="text-sm flex items-center bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 px-3 py-1 rounded hover:bg-gray-100 dark:bg-gray-700 shadow-sm font-semibold text-indigo-900">
                    <Eye size={14} className="mr-1"/> Detalhes
                  </button>
                  <button onClick={() => setPrintLayout({ type: 'ocorrencia', data: c })} className="text-sm flex items-center bg-indigo-900 text-white px-3 py-1 rounded hover:bg-indigo-800 shadow-sm font-semibold">
                    <Printer size={14} className="mr-1"/> Imprimir ROP
                  </button>
               </div>
             </div>
           )
        })}
        {filteredOcs.length === 0 && <p className="text-gray-500 dark:text-gray-400">Nenhuma ocorrência encontrada.</p>}
      </div>
    </div>
  );
}
