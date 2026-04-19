import React, { useState } from 'react';
import { Plus, Info, Search, Edit, Trash2, ArrowUp, ArrowDown, Download } from 'lucide-react';
import { OPMS_VTR } from '../../constants/fleet';

export default function AdminViaturas({ viaturas, onAdd, onEdit, onDelete, canDelete }) {
  const [placa, setPlaca] = useState('');
  const [prefixo, setPrefixo] = useState('');
  const [modelo, setModelo] = useState('');
  const [condicao, setCondicao] = useState('');
  const [localInoperante, setLocalInoperante] = useState('');
  const [tipoVeiculo, setTipoVeiculo] = useState('');
  const [opmOrigem, setOpmOrigem] = useState('');
  const [opmCedida, setOpmCedida] = useState('');
  const [origem, setOrigem] = useState('');
  const [uso, setUso] = useState('');
  const [estadoConservacao, setEstadoConservacao] = useState('');
  const [dataBaixa, setDataBaixa] = useState('');
  const [motivoBaixa, setMotivoBaixa] = useState('');
  const [filterBusca, setFilterBusca] = useState('');
  const [sortKey, setSortKey] = useState('prefixo');
  const [sortOrder, setSortOrder] = useState('asc');
  const [editingVtr, setEditingVtr] = useState(null);

  // ===== NOVOS ESTADOS PARA PAGINAÇÃO =====
  const [linhasPorPagina, setLinhasPorPagina] = useState(20);
  const [paginaAtual, setPaginaAtual] = useState(1);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (placa && prefixo && modelo && condicao && tipoVeiculo && opmOrigem && origem && uso && estadoConservacao) {
      const finalOpm = opmOrigem === 'CEDIDA' ? opmCedida.toUpperCase() : opmOrigem;
      const finalTipo = tipoVeiculo || 'CARRO';
      const finalDataBaixa = condicao === 'Inoperante' ? dataBaixa : '';
      const finalMotivoBaixa = condicao === 'Inoperante' ? motivoBaixa.toUpperCase() : '';
      onAdd(placa.toUpperCase(), prefixo.toUpperCase(), modelo.toUpperCase(), condicao, condicao === 'Inoperante' ? localInoperante.toUpperCase() : '', finalTipo, finalOpm, origem, uso, estadoConservacao, finalDataBaixa, finalMotivoBaixa);
      setPlaca(''); setPrefixo(''); setModelo(''); setCondicao(''); setLocalInoperante(''); setOpmCedida(''); setTipoVeiculo(''); setOpmOrigem(''); setOrigem(''); setUso(''); setEstadoConservacao(''); setDataBaixa(''); setMotivoBaixa('');
    }
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    const finalOpm = editingVtr.opmOrigem === 'CEDIDA' ? (editingVtr.opmCedida || '').toUpperCase() : (editingVtr.opmOrigem || OPMS_VTR[0]);
    const finalTipoVeiculo = editingVtr.tipoVeiculo || 'CARRO';
    const finalPlaca = (editingVtr.placa || '').toUpperCase();
    const finalPrefixo = (editingVtr.prefixo || '').toUpperCase();
    const finalModelo = (editingVtr.modelo || '').toUpperCase();
    const finalCondicao = editingVtr.condicao || 'Operante';
    const finalLocalInoperante = finalCondicao === 'Inoperante' ? (editingVtr.localInoperante || '').toUpperCase() : '';
    const finalDataBaixa = finalCondicao === 'Inoperante' ? (editingVtr.dataBaixa || '') : '';
    const finalMotivoBaixa = finalCondicao === 'Inoperante' ? (editingVtr.motivoBaixa || '').toUpperCase() : '';
    onEdit(editingVtr.id, finalPlaca, finalPrefixo, finalModelo, finalCondicao, finalLocalInoperante, finalTipoVeiculo, finalOpm, editingVtr.origem || '', editingVtr.uso || '', editingVtr.estadoConservacao || '', finalDataBaixa, finalMotivoBaixa);
    setEditingVtr(null);
  };

  const isCedidaEdit = editingVtr?.opmOrigem === 'CEDIDA' || (editingVtr && !OPMS_VTR.includes(editingVtr.opmOrigem));

  const toggleSort = (key) => {
    if (sortKey === key) setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortOrder('asc'); }
  };

  const exportToExcel = () => {
    const headers = ['Prefixo', 'Placa', 'Modelo', 'Tipo Veículo', 'OPM', 'Origem', 'Uso', 'Estado Conservação', 'Status', 'Local/Motivo', 'Data Baixa'];
    const rows = sortedViaturas.map(v => [
      v.prefixo || '',
      v.placa || '',
      v.modelo || '',
      v.tipoVeiculo || 'CARRO',
      v.opmOrigem || '',
      v.origem || '',
      v.uso || '',
      v.estadoConservacao || '',
      v.condicao || '',
      v.condicao === 'Inoperante' ? `${v.localInoperante || ''} - ${v.motivoBaixa || ''}` : '',
      v.dataBaixa || ''
    ]);

    const csvContent = [headers.join(';'), ...rows.map(r => r.map(cell => `"${String(cell).replaceAll('"', '""')}"`).join(';'))].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Frota_${new Date().toLocaleDateString('pt-BR').replace(/\//g, '-')}.csv`;
    link.click();
  };

  const filteredViaturas = (viaturas || []).filter(v => {
    if (!filterBusca) return true;
    const termo = filterBusca.toUpperCase();
    return (
      (v.prefixo || '').toUpperCase().includes(termo) ||
      (v.placa || '').toUpperCase().includes(termo) ||
      (v.modelo || '').toUpperCase().includes(termo) ||
      (v.tipoVeiculo || '').toUpperCase().includes(termo) ||
      (v.opmOrigem || '').toUpperCase().includes(termo) ||
      (v.condicao || '').toUpperCase().includes(termo) ||
      (v.localInoperante || '').toUpperCase().includes(termo)
    );
  });

  const sortedViaturas = [...filteredViaturas].sort((a, b) => {
    let valA = a[sortKey] || '';
    let valB = b[sortKey] || '';
    if (sortKey === 'placa') { valA = (a.placa || '') + (a.modelo || ''); valB = (b.placa || '') + (b.modelo || ''); }
    if (sortKey === 'opmOrigem') { valA = (a.opmOrigem || '') + (a.tipoVeiculo || ''); valB = (b.opmOrigem || '') + (b.tipoVeiculo || ''); }
    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  // ===== LÓGICA DE PAGINAÇÃO =====
  const totalPaginas = linhasPorPagina === 999999 ? 1 : Math.ceil(sortedViaturas.length / linhasPorPagina);
  const indiceInicial = (paginaAtual - 1) * (linhasPorPagina === 999999 ? sortedViaturas.length : linhasPorPagina);
  const indiceFinal = linhasPorPagina === 999999 ? sortedViaturas.length : indiceInicial + linhasPorPagina;
  const viaturasPaginadas = sortedViaturas.slice(indiceInicial, indiceFinal);

  const handleMudarPaginacao = (novasLinhas) => {
    setLinhasPorPagina(novasLinhas);
    setPaginaAtual(1);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Gestão de Frota</h2>

      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-bold mb-4 border-b border-gray-200 dark:border-gray-700 pb-2 text-[#004b23] dark:text-gray-100">Cadastrar Nova Viatura / Motocicleta</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Linha 1: Informações Básicas */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <label className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">Tipo de Veículo</label>
              <select required className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded font-bold bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={tipoVeiculo} onChange={e => setTipoVeiculo(e.target.value)}>
                <option value="">Selecione</option>
                <option value="CARRO">CARRO (Viatura)</option>
                <option value="MOTO">MOTO (Motocicleta)</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">Prefixo</label>
              <input required className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded uppercase bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={prefixo} onChange={e => setPrefixo(e.target.value.toUpperCase())} placeholder="Ex: CP-3045"/>
            </div>
            <div>
              <label className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">Placa</label>
              <input required className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded uppercase bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={placa} onChange={e => setPlaca(e.target.value.toUpperCase())} placeholder="Ex: ABC-1234"/>
            </div>
            <div>
              <label className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">Modelo</label>
              <input required className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded uppercase bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={modelo} onChange={e => setModelo(e.target.value.toUpperCase())} placeholder="Ex: Hilux / XRE 300"/>
            </div>
            <div>
              <label className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">OPM de Origem</label>
              <select required className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={opmOrigem} onChange={e => setOpmOrigem(e.target.value)}>
                <option value="">Selecione</option>
                {OPMS_VTR.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          </div>

          {/* Linha 2: OPM Cedida (se necessário) */}
          {opmOrigem === 'CEDIDA' && (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="md:col-span-5">
                <label className="text-xs text-blue-600 dark:text-blue-400 font-bold uppercase">Qual OPM Cedente?</label>
                <input required className="w-full p-2 border border-blue-300 dark:border-blue-600 rounded focus:ring-blue-500 uppercase bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={opmCedida} onChange={e => setOpmCedida(e.target.value.toUpperCase())} placeholder="Ex: BPRE / BPMA"/>
              </div>
            </div>
          )}

          {/* Linha 3: Origem e Uso */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 bg-blue-50 dark:bg-gray-700 p-4 rounded-lg border border-blue-200 dark:border-gray-600">
            <div>
              <label className="text-xs text-blue-700 dark:text-blue-400 font-bold uppercase">Origem da VTR</label>
              <select required className="w-full p-2 border border-blue-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" value={origem} onChange={e => setOrigem(e.target.value)}>
                <option value="">Selecione</option>
                <option value="ORGANICA">Orgânica (Própria)</option>
                <option value="LOCADA">Locada</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">Uso</label>
              <select required className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={uso} onChange={e => setUso(e.target.value)}>
                <option value="">Selecione</option>
                <option value="OPERACIONAL">Operacional</option>
                <option value="ADMINISTRATIVA">Administrativa</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">Estado de Conservação</label>
              <select required className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={estadoConservacao} onChange={e => setEstadoConservacao(e.target.value)}>
                <option value="">Selecione</option>
                <option value="Excelente">Excelente</option>
                <option value="Bom">Bom</option>
                <option value="Regular">Regular (Necessita reparos)</option>
                <option value="Ruim">Ruim</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">Status Inicial</label>
              <select required className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={condicao} onChange={e => setCondicao(e.target.value)}>
                <option value="">Selecione</option>
                <option value="Operante">Operante</option>
                <option value="Inoperante">Inoperante / Baixada</option>
              </select>
            </div>
          </div>

          {/* Linha 4: Campos condicionais (Inoperante) */}
          {condicao === 'Inoperante' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-red-50 dark:bg-red-900 p-4 rounded-lg border border-red-200 dark:border-red-800">
              <div>
                <label className="text-xs text-red-600 dark:text-red-400 font-bold uppercase">Local (Oficina, Pátio, etc.)</label>
                <input required className="w-full p-2 border border-red-300 dark:border-red-700 rounded focus:ring-red-500 uppercase bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={localInoperante} onChange={e => setLocalInoperante(e.target.value.toUpperCase())} placeholder="Onde está?"/>
              </div>
              <div>
                <label className="text-xs text-red-600 dark:text-red-400 font-bold uppercase">Data da Baixa</label>
                <input type="date" className="w-full p-2 border border-red-300 dark:border-red-700 rounded focus:ring-red-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={dataBaixa} onChange={e => setDataBaixa(e.target.value)}/>
              </div>
              <div>
                <label className="text-xs text-red-600 dark:text-red-400 font-bold uppercase">Motivo da Baixa</label>
                <input className="w-full p-2 border border-red-300 dark:border-red-700 rounded focus:ring-red-500 uppercase bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={motivoBaixa} onChange={e => setMotivoBaixa(e.target.value.toUpperCase())} placeholder="Ex: Sinistro, Pane, Furto"/>
              </div>
            </div>
          )}

          {/* Botão de Submissão */}
          <div className="flex justify-end">
            <button type="submit" className="bg-[#ffb703] text-[#004b23] font-bold px-6 py-2 rounded flex justify-center items-center hover:bg-yellow-500 transition shadow"><Plus size={20} className="mr-1"/> Adicionar Frota</button>
          </div>
        </form>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow overflow-hidden border border-gray-200 dark:border-gray-700">
        <div className="p-4 bg-yellow-50 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 text-sm flex items-center border-b border-yellow-100 dark:border-yellow-800">
          <Info size={16} className="mr-2 min-w-max"/>
          Atualize todos os campos clicando em Editar (lápis). Para viaturas inoperantes, preencha data e motivo da baixa.
        </div>
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex flex-col md:flex-row gap-4 md:items-center md:justify-between">
          <div className="relative w-full md:w-1/2">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500" size={18} />
            <input
              type="text"
              placeholder="Buscar por prefixo, placa, modelo, OPM, status..."
              className="w-full pl-10 p-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-[#004b23] uppercase text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              value={filterBusca}
              onChange={e => setFilterBusca(e.target.value)}
            />
          </div>
          <button onClick={exportToExcel} className="bg-green-600 text-white px-4 py-2 rounded-lg flex items-center justify-center space-x-2 hover:bg-green-700 shadow-sm font-bold text-sm transition">
            <Download size={18} /> <span>Exportar Excel</span>
          </button>
        </div>
        <div className="overflow-x-auto">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#004b23] dark:bg-[#003d1a] text-white sticky top-0">
                <tr>
                  <th className="p-3 cursor-pointer hover:bg-[#003a1a] dark:hover:bg-[#002d15] transition whitespace-nowrap" onClick={() => toggleSort('prefixo')}>
                    Prefixo {sortKey === 'prefixo' && (sortOrder === 'asc' ? <ArrowUp size={12} className="inline ml-1"/> : <ArrowDown size={12} className="inline ml-1"/>)}
                  </th>
                  <th className="p-3 cursor-pointer hover:bg-[#003a1a] dark:hover:bg-[#002d15] transition whitespace-nowrap" onClick={() => toggleSort('placa')}>
                    Placa / Modelo {sortKey === 'placa' && (sortOrder === 'asc' ? <ArrowUp size={12} className="inline ml-1"/> : <ArrowDown size={12} className="inline ml-1"/>)}
                  </th>
                  <th className="p-3 whitespace-nowrap">OPM</th>
                  <th className="p-3 whitespace-nowrap">Origem</th>
                  <th className="p-3 whitespace-nowrap">Uso</th>
                  <th className="p-3 whitespace-nowrap">Conservação</th>
                  <th className="p-3 cursor-pointer hover:bg-[#003a1a] dark:hover:bg-[#002d15] transition whitespace-nowrap" onClick={() => toggleSort('condicao')}>
                    Status {sortKey === 'condicao' && (sortOrder === 'asc' ? <ArrowUp size={12} className="inline ml-1"/> : <ArrowDown size={12} className="inline ml-1"/>)}
                  </th>
                  <th className="p-3 text-right whitespace-nowrap">Ações</th>
                </tr>
              </thead>
              <tbody>
                {viaturasPaginadas.map(v => (
                  <tr key={v.id} className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="p-3 font-bold text-[#004b23] dark:text-gray-100">{v.prefixo} <span className="text-[8px] text-gray-400 dark:text-gray-500 font-normal ml-1 border rounded px-1">{v.tipoVeiculo || 'CARRO'}</span></td>
                    <td className="p-3 text-xs text-gray-600 dark:text-gray-400">
                      <span className="font-bold text-gray-700 dark:text-gray-300">{v.placa || <span className="text-gray-400 dark:text-gray-500 italic text-xs">Pendente</span>}</span><br/>
                      <span className="text-xs text-gray-500 dark:text-gray-400">{v.modelo || <span className="text-gray-400 dark:text-gray-500 italic">Pendente</span>}</span>
                    </td>
                    <td className="p-3 text-xs">
                      <span className="text-xs font-bold text-blue-800 bg-blue-100 px-2 py-0.5 rounded">{v.opmOrigem || '3ºBPM'}</span>
                    </td>
                    <td className="p-3 text-xs">
                      <span className={`px-2 py-0.5 rounded font-bold ${v.origem === 'ORGANICA' ? 'bg-purple-100 text-purple-800' : v.origem === 'LOCADA' ? 'bg-orange-100 text-orange-800' : 'bg-gray-100 text-gray-600'}`}>
                        {v.origem || '--'}
                      </span>
                    </td>
                    <td className="p-3 text-xs">
                      <span className={`px-2 py-0.5 rounded font-bold ${v.uso === 'OPERACIONAL' ? 'bg-green-100 text-green-800' : v.uso === 'ADMINISTRATIVA' ? 'bg-gray-100 text-gray-600' : 'bg-gray-100 text-gray-600'}`}>
                        {v.uso ? v.uso.substring(0, 4) : '--'}
                      </span>
                    </td>
                    <td className="p-3 text-xs">
                      <span className={`px-2 py-0.5 rounded font-bold ${v.estadoConservacao === 'Excelente' ? 'bg-green-100 text-green-800' : v.estadoConservacao === 'Bom' ? 'bg-blue-100 text-blue-800' : v.estadoConservacao === 'Regular' ? 'bg-yellow-100 text-yellow-800' : v.estadoConservacao === 'Ruim' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-600'}`}>
                        {v.estadoConservacao || '--'}
                      </span>
                    </td>
                    <td className="p-3">
                      {v.condicao === 'Inoperante'
                        ? <div className="text-xs"><span className="bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 px-2 py-1 rounded font-bold block mb-1">Baixada</span><span className="text-gray-600 dark:text-gray-400">{v.dataBaixa ? new Date(v.dataBaixa).toLocaleDateString() : '--'}</span></div>
                        : <span className="bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 text-xs px-2 py-1 rounded font-bold">Operante</span>
                      }
                    </td>
                    <td className="p-3 text-right space-x-1">
                      <button onClick={() => setEditingVtr({
                        ...v,
                        tipoVeiculo: v.tipoVeiculo || 'CARRO',
                        opmOrigem: OPMS_VTR.includes(v.opmOrigem) ? v.opmOrigem : 'CEDIDA',
                        opmCedida: !OPMS_VTR.includes(v.opmOrigem) ? v.opmOrigem : ''
                      })} className="text-[#004b23] dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900 p-2 rounded transition" title="Editar Viatura"><Edit size={16}/></button>
                      {canDelete && (
                        <button onClick={() => { if (window.confirm('Excluir registo permanentemente?')) onDelete(v.id) }} className="text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900 p-2 rounded transition" title="Excluir"><Trash2 size={16}/></button>
                      )}
                    </td>
                  </tr>
                ))}
                {sortedViaturas.length === 0 && <tr><td colSpan="8" className="p-6 text-center text-gray-500 dark:text-gray-400">Nenhum veículo encontrado.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        {/* ===== SEÇÃO DE PAGINAÇÃO ===== */}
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
              Mostrando {viaturasPaginadas.length > 0 ? indiceInicial + 1 : 0} até {Math.min(indiceFinal, sortedViaturas.length)} de {sortedViaturas.length} viaturas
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
      </div>

      {editingVtr && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-2xl w-full shadow-2xl my-8 border border-gray-200 dark:border-gray-700">
            <h3 className="text-xl font-bold text-[#004b23] dark:text-gray-100 mb-4 border-b border-gray-200 dark:border-gray-700 pb-2">Editar Frota</h3>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              {/* Seção 1: Informações Básicas */}
              <div>
                <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3 text-[#004b23] dark:text-blue-400">Informações Básicas</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400">Tipo de Veículo</label>
                    <select className="mt-1 w-full p-2 border border-gray-300 dark:border-gray-600 rounded focus:ring-[#004b23] font-bold text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={editingVtr.tipoVeiculo || 'CARRO'} onChange={e => setEditingVtr({...editingVtr, tipoVeiculo: e.target.value})}>
                      <option value="CARRO">CARRO (Viatura)</option>
                      <option value="MOTO">MOTO (Motocicleta)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400">Prefixo</label>
                    <input required type="text" className="mt-1 w-full p-2 border border-gray-300 dark:border-gray-600 rounded focus:ring-[#004b23] uppercase font-bold text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={editingVtr.prefixo} onChange={e => setEditingVtr({...editingVtr, prefixo: e.target.value.toUpperCase()})} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400">Placa</label>
                    <input type="text" className="mt-1 w-full p-2 border border-gray-300 dark:border-gray-600 rounded focus:ring-[#004b23] uppercase text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={editingVtr.placa} onChange={e => setEditingVtr({...editingVtr, placa: e.target.value.toUpperCase()})} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400">Modelo</label>
                    <input type="text" className="mt-1 w-full p-2 border border-gray-300 dark:border-gray-600 rounded focus:ring-[#004b23] uppercase text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={editingVtr.modelo} onChange={e => setEditingVtr({...editingVtr, modelo: e.target.value.toUpperCase()})} />
                  </div>
                </div>
              </div>

              {/* Seção 2: OPM */}
              <div>
                <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3 text-[#004b23] dark:text-blue-400">OPM de Origem</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <select className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded focus:ring-[#004b23] text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={editingVtr.opmOrigem || '3ºBPM'} onChange={e => setEditingVtr({...editingVtr, opmOrigem: e.target.value})}>
                      {OPMS_VTR.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                  {isCedidaEdit && (
                    <div>
                      <input required type="text" placeholder="Qual OPM Cedente?" className="w-full p-2 border border-blue-300 dark:border-blue-600 rounded focus:ring-blue-500 uppercase text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={editingVtr.opmCedida || ''} onChange={e => setEditingVtr({...editingVtr, opmCedida: e.target.value.toUpperCase()})} />
                    </div>
                  )}
                </div>
              </div>

              {/* Seção 3: Características */}
              <div className="bg-blue-50 dark:bg-gray-700 p-3 rounded-lg border border-blue-200 dark:border-gray-600">
                <h4 className="text-sm font-bold text-blue-800 dark:text-blue-400 mb-3">Características da Viatura</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Origem</label>
                    <select className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" value={editingVtr.origem || ''} onChange={e => setEditingVtr({...editingVtr, origem: e.target.value})}>
                      <option value="">Selecione</option>
                      <option value="ORGANICA">Orgânica (Própria)</option>
                      <option value="LOCADA">Locada</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Uso</label>
                    <select className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" value={editingVtr.uso || ''} onChange={e => setEditingVtr({...editingVtr, uso: e.target.value})}>
                      <option value="">Selecione</option>
                      <option value="OPERACIONAL">Operacional</option>
                      <option value="ADMINISTRATIVA">Administrativa</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Estado Conservação</label>
                    <select className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" value={editingVtr.estadoConservacao || ''} onChange={e => setEditingVtr({...editingVtr, estadoConservacao: e.target.value})}>
                      <option value="">Selecione</option>
                      <option value="Excelente">Excelente</option>
                      <option value="Bom">Bom</option>
                      <option value="Regular">Regular (Necessita reparos)</option>
                      <option value="Ruim">Ruim</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Seção 4: Status */}
              <div>
                <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3 text-[#004b23] dark:text-blue-400">Status Operacional</h4>
                <div className="grid grid-cols-1 gap-3">
                  <select className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded focus:ring-[#004b23] text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={editingVtr.condicao || 'Operante'} onChange={e => setEditingVtr({...editingVtr, condicao: e.target.value})}>
                    <option value="Operante">Operante</option>
                    <option value="Inoperante">Inoperante / Baixada</option>
                  </select>
                </div>
              </div>

              {/* Seção 5: Dados de Baixa (condicional) */}
              {editingVtr.condicao === 'Inoperante' && (
                <div className="bg-red-50 dark:bg-red-900 p-3 rounded-lg border border-red-200 dark:border-red-800">
                  <h4 className="text-sm font-bold text-red-800 dark:text-red-400 mb-3">Informações de Baixa</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-red-600 dark:text-red-400 mb-1">Local (Oficina, Pátio, etc.)</label>
                      <input required type="text" className="w-full p-2 border border-red-300 dark:border-red-700 rounded focus:ring-red-500 uppercase text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" value={editingVtr.localInoperante || ''} onChange={e => setEditingVtr({...editingVtr, localInoperante: e.target.value.toUpperCase()})} placeholder="Onde está?" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-red-600 dark:text-red-400 mb-1">Data da Baixa</label>
                      <input type="date" className="w-full p-2 border border-red-300 dark:border-red-700 rounded focus:ring-red-500 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" value={editingVtr.dataBaixa || ''} onChange={e => setEditingVtr({...editingVtr, dataBaixa: e.target.value})} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-red-600 dark:text-red-400 mb-1">Motivo da Baixa</label>
                      <input type="text" className="w-full p-2 border border-red-300 dark:border-red-700 rounded focus:ring-red-500 uppercase text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" value={editingVtr.motivoBaixa || ''} onChange={e => setEditingVtr({...editingVtr, motivoBaixa: e.target.value.toUpperCase()})} placeholder="Ex: Sinistro, Pane, Furto" />
                    </div>
                  </div>
                </div>
              )}

              {/* Botões */}
              <div className="flex space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button type="button" onClick={() => setEditingVtr(null)} className="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-bold py-2 rounded hover:bg-gray-300 dark:hover:bg-gray-600 transition">Cancelar</button>
                <button type="submit" className="flex-1 bg-[#ffb703] dark:bg-[#fcd34d] text-[#004b23] dark:text-[#004b23] font-bold py-2 rounded hover:bg-yellow-400 dark:hover:bg-yellow-300 transition shadow">Salvar Alterações</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
