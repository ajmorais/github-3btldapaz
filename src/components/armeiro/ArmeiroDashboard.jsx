import React, { useState } from 'react';
import {
  ShieldAlert, AlertTriangle, Plus, XCircle, Calendar,
  Download, ArrowUp, ArrowDown, Edit, Trash2, CheckCircle
} from 'lucide-react';
import { getTodayFortalezaStr } from '../../utils/dateUtils';
import { POSTOS_GRADUACOES } from '../../constants/serviceConstants';
import { CATEGORIAS_MATERIAL } from '../../constants/materials';
import {
  getNumericValue,
  sanitizeNumericInput,
  getMaterialAvailableQuantity,
  getMaterialStatusLabel,
} from '../../rules/materialRules';

export default function ArmeiroDashboard({ materiais, cautelas, onAddMaterial, onEditMaterial, onDeleteMaterial, onDeleteCautelaHistory, onApproveCautela, onRejectCautela, onDevolver, showToast, isDev, userData }) {
  const [aba, setAba] = useState('pendentes');
  const [kpiFilter, setKpiFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [devolverData, setDevolverData] = useState(null);
  const [rejeicaoData, setRejeicaoData] = useState(null);

  const [invSortKey, setInvSortKey] = useState('categoria');
  const [invSortOrder, setInvSortOrder] = useState('asc');

  const hoje = getTodayFortalezaStr();
  const cautelasPendentes = cautelas.filter(c => c.status === 'Pendente' && (!c.requestedArmeiro?.matricula || c.requestedArmeiro.matricula === userData?.matricula || isDev));
  const cautelasAtivas = cautelas.filter(c => c.status === 'Ativa');
  const cautelasAtrasadas = cautelasAtivas.filter(c => c.dataPrevistaDevolucao < hoje);

  const materiaisEmManutencao = materiais.filter(m => m.status === 'Manutenção' || m.status === 'Baixado').length;
  const armasCauteladas = cautelasAtivas.reduce((acc, c) => acc + (c.itensSolicitados || []).filter(i => i.categoria === 'Armamento').reduce((s, i) => s + getNumericValue(i.quantidadeSolicitada, 1), 0), 0);
  const equipamentosCautelados = cautelasAtivas.reduce((acc, c) => acc + (c.itensSolicitados || []).filter(i => i.categoria !== 'Armamento').reduce((s, i) => s + getNumericValue(i.quantidadeSolicitada, 1), 0), 0);

  const materialVazio = { categoria: '', tipo: '', marca: '', modelo: '', calibre: '', numeroSerie: '', lote: '', quantidadeTotal: '1', tamanho: '', dataValidade: '', condicao: 'Novo', status: 'Disponível', observacao: '' };
  const [novoMaterial, setNovoMaterial] = useState(materialVazio);

  const handleKpiClick = (filtro) => {
    setKpiFilter(filtro);
    if (filtro === 'manutencao') setAba('inventario');
    else setAba('cautelas');
  };

  const displayedCautelasAtivas = cautelasAtivas.filter(c => {
    if (kpiFilter === 'atrasadas') return c.dataPrevistaDevolucao < hoje;
    if (kpiFilter === 'armas_rua') return c.itensSolicitados?.some(n => n.categoria === 'Armamento');
    if (kpiFilter === 'equip_rua') return c.itensSolicitados?.some(n => n.categoria !== 'Armamento');
    return true;
  });

  const displayedInventario = materiais.filter(m => {
    if (kpiFilter === 'manutencao') return m.status === 'Manutenção' || m.status === 'Baixado';
    return true;
  });

  const toggleInvSort = (key) => {
    if (invSortKey === key) setInvSortOrder(invSortOrder === 'asc' ? 'desc' : 'asc');
    else { setInvSortKey(key); setInvSortOrder('asc'); }
  };

  const sortedInventario = [...displayedInventario].sort((a, b) => {
    let valA = a[invSortKey] || '';
    let valB = b[invSortKey] || '';
    if (invSortKey === 'marca') { valA = (a.marca || '') + (a.modelo || ''); valB = (b.marca || '') + (b.modelo || ''); }
    if (invSortKey === 'numeroSerie') { valA = (a.numeroSerie || '') + (a.lote || ''); valB = (b.numeroSerie || '') + (b.lote || ''); }
    if (invSortKey === 'quantidadeTotal') { valA = getNumericValue(a.quantidadeTotal, 1); valB = getNumericValue(b.quantidadeTotal, 1); }
    if (valA < valB) return invSortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return invSortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  const exportCautelasCSV = () => {
    const headers = ['ID Cautela', 'Status', 'Policial', 'Matrícula', 'OPM', 'Itens Cautelados', 'Data Retirada', 'Data Prevista', 'Data Devolução', 'Observação'];
    const rows = cautelas.map(c => [
      `"${c.id}"`, `"${c.status}"`, `"${c.postoGraduacao} ${c.nomeGuerra}"`, `"${c.matricula}"`, `"${c.opm}"`,
      `"${(c.itensNomes || []).join(' | ')}"`, `"${c.dataRetirada ? c.dataRetirada.split('-').reverse().join('/') : ''}"`,
      `"${c.dataPrevistaDevolucao ? c.dataPrevistaDevolucao.split('-').reverse().join('/') : ''}"`,
      `"${c.dataDevolucao ? new Date(c.dataDevolucao).toLocaleDateString() : ''}"`,
      `"${(c.observacaoDevolucao || c.motivoRejeicao || '').replace(/"/g, '""')}"`
    ].join(';'));

    const csvContent = "\uFEFF" + [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', 'Historico_Geral_Reserva.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!novoMaterial.categoria || !novoMaterial.tipo) return showToast("Categoria e tipo do material são obrigatórios.", "error");

    const payload = {
      ...novoMaterial,
      quantidadeTotal: sanitizeNumericInput(novoMaterial.quantidadeTotal) || '1',
    };

    if (editingMaterial) {
      onEditMaterial(editingMaterial.id, payload);
    } else {
      onAddMaterial(payload);
    }

    setShowModal(false);
    setEditingMaterial(null);
    setNovoMaterial(materialVazio);
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col md:flex-row md:justify-between md:items-center space-y-4 md:space-y-0">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 flex items-center"><ShieldAlert className="mr-2 text-[#004b23]"/> Gestão de Reserva (Armeiro)</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Controle de solicitações, cautelas, armamentos e patrimônio operacional.</p>
        </div>
        <button onClick={() => { setEditingMaterial(null); setNovoMaterial(materialVazio); setShowModal(true); }} className="bg-[#004b23] text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-green-800 shadow-sm font-bold text-sm transition">
          <Plus size={18} /> <span>Cadastrar Material</span>
        </button>
      </div>

      {cautelasAtrasadas.length > 0 && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded shadow-sm animate-pulse">
          <div className="flex items-start">
            <AlertTriangle className="text-red-600 mt-0.5 mr-3 flex-shrink-0" size={24} />
            <div>
              <h3 className="font-bold text-red-900 text-lg">Alerta de Cautelas Atrasadas</h3>
              <p className="text-red-800 text-sm mt-1">Existem <b>{cautelasAtrasadas.length}</b> cautelas que já passaram da data prevista de devolução.</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <button onClick={() => { setAba('pendentes'); setKpiFilter('all'); }} className={`bg-white dark:bg-gray-800 p-5 rounded-xl shadow-sm border-l-4 border-yellow-500 text-left hover:scale-105 transition cursor-pointer ${aba === 'pendentes' ? 'ring-2 ring-yellow-300' : ''}`}>
          <p className="text-gray-500 dark:text-gray-400 text-xs font-bold uppercase mb-1">Solicitações Pendentes</p>
          <div className="text-2xl font-black text-yellow-700">{cautelasPendentes.length}</div>
        </button>
        <button onClick={() => handleKpiClick('armas_rua')} className={`bg-white dark:bg-gray-800 p-5 rounded-xl shadow-sm border-l-4 border-blue-500 text-left hover:scale-105 transition cursor-pointer ${kpiFilter === 'armas_rua' ? 'ring-2 ring-blue-300' : ''}`}>
          <p className="text-gray-500 dark:text-gray-400 text-xs font-bold uppercase mb-1">Armamentos na Rua</p>
          <div className="text-2xl font-black text-blue-700">{armasCauteladas}</div>
        </button>
        <button onClick={() => handleKpiClick('equip_rua')} className={`bg-white dark:bg-gray-800 p-5 rounded-xl shadow-sm border-l-4 border-teal-500 text-left hover:scale-105 transition cursor-pointer ${kpiFilter === 'equip_rua' ? 'ring-2 ring-teal-300' : ''}`}>
          <p className="text-gray-500 dark:text-gray-400 text-xs font-bold uppercase mb-1">Outros Equip. na Rua</p>
          <div className="text-2xl font-black text-teal-700">{equipamentosCautelados}</div>
        </button>
        <button onClick={() => handleKpiClick('manutencao')} className={`bg-white dark:bg-gray-800 p-5 rounded-xl shadow-sm border-l-4 border-orange-500 text-left hover:scale-105 transition cursor-pointer ${kpiFilter === 'manutencao' ? 'ring-2 ring-orange-300' : ''}`}>
          <p className="text-gray-500 dark:text-gray-400 text-xs font-bold uppercase mb-1">Manutenção / Baixados</p>
          <div className="text-2xl font-black text-orange-600">{materiaisEmManutencao}</div>
        </button>
        <button onClick={() => handleKpiClick('atrasadas')} className={`bg-white dark:bg-gray-800 p-5 rounded-xl shadow-sm border-l-4 border-red-500 text-left hover:scale-105 transition cursor-pointer ${kpiFilter === 'atrasadas' ? 'ring-2 ring-red-300' : ''}`}>
          <p className="text-gray-500 dark:text-gray-400 text-xs font-bold uppercase mb-1">Cautelas Atrasadas</p>
          <div className="text-2xl font-black text-red-600">{cautelasAtrasadas.length}</div>
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden border border-gray-200 dark:border-gray-700">
        <div className="flex border-b text-sm font-bold text-gray-500 dark:text-gray-400 overflow-x-auto">
          <button onClick={() => {setAba('pendentes'); setKpiFilter('all');}} className={`px-6 py-4 text-center hover:bg-gray-50 dark:bg-gray-700 transition whitespace-nowrap ${aba === 'pendentes' ? 'text-[#004b23] border-b-4 border-[#004b23] bg-green-50' : ''}`}>
            SOLICITAÇÕES PENDENTES ({cautelasPendentes.length})
          </button>
          <button onClick={() => {setAba('cautelas'); setKpiFilter('all');}} className={`px-6 py-4 text-center hover:bg-gray-50 dark:bg-gray-700 transition whitespace-nowrap ${aba === 'cautelas' ? 'text-[#004b23] border-b-4 border-[#004b23] bg-green-50' : ''}`}>
            CAUTELAS ATIVAS ({cautelasAtivas.length})
          </button>
          <button onClick={() => {setAba('inventario'); setKpiFilter('all');}} className={`px-6 py-4 text-center hover:bg-gray-50 dark:bg-gray-700 transition whitespace-nowrap ${aba === 'inventario' ? 'text-[#004b23] border-b-4 border-[#004b23] bg-green-50' : ''}`}>
            INVENTÁRIO GERAL ({materiais.length})
          </button>
          <button onClick={() => {setAba('historico'); setKpiFilter('all');}} className={`px-6 py-4 text-center hover:bg-gray-50 dark:bg-gray-700 transition whitespace-nowrap ${aba === 'historico' ? 'text-[#004b23] border-b-4 border-[#004b23] bg-green-50' : ''}`}>
            HISTÓRICO (GERAL)
          </button>
        </div>

        {aba === 'pendentes' && (
          <div className="overflow-x-auto p-4">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="text-xs text-gray-500 dark:text-gray-400 uppercase bg-gray-100 dark:bg-gray-700">
                <tr>
                  <th className="p-3">Policial / OPM</th>
                  <th className="p-3">Solicitação</th>
                  <th className="p-3">Armeiro / Datas</th>
                  <th className="p-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody>
                {cautelasPendentes.map(c => (
                  <tr key={c.id} className="border-b hover:bg-gray-50 dark:bg-gray-700">
                    <td className="p-3">
                      <strong className="block text-gray-800 dark:text-gray-100 uppercase">{c.postoGraduacao} {c.nomeGuerra}</strong>
                      <span className="text-[10px] text-gray-500 dark:text-gray-400 uppercase">{c.matricula} • {c.opm}</span>
                    </td>
                    <td className="p-3">
                      <ul className="list-disc pl-4 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        {(c.itensNomes || []).map((nome, i) => <li key={i}>{nome}</li>)}
                      </ul>
                    </td>
                    <td className="p-3 text-xs">
                      <div className="font-bold text-blue-700 uppercase">{c.requestedArmeiro?.posto} {c.requestedArmeiro?.nome}</div>
                      <div className="text-gray-500 dark:text-gray-400">Solicitada em {new Date(c.dataRegistro).toLocaleString()}</div>
                      <div className="text-gray-500 dark:text-gray-400">Prev.: {c.dataPrevistaDevolucao?.split('-').reverse().join('/')}</div>
                    </td>
                    <td className="p-3 text-right space-y-2">
                      <button onClick={() => onApproveCautela(c.id, { posto: userData?.posto, matricula: userData?.matricula, nome: userData?.name })} className="w-full bg-green-600 text-white px-3 py-2 rounded shadow text-xs font-bold hover:bg-green-700 transition">
                        Aprovar cautela
                      </button>
                      <button onClick={() => setRejeicaoData({ cautelaId: c.id, motivo: '' })} className="w-full bg-red-600 text-white px-3 py-2 rounded shadow text-xs font-bold hover:bg-red-700 transition">
                        Rejeitar cautela
                      </button>
                    </td>
                  </tr>
                ))}
                {cautelasPendentes.length === 0 && <tr><td colSpan="4" className="p-8 text-center text-gray-500 dark:text-gray-400 italic">Nenhuma solicitação pendente para este armeiro.</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {aba === 'cautelas' && (
          <div className="overflow-x-auto p-4">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="text-xs text-gray-500 dark:text-gray-400 uppercase bg-gray-100 dark:bg-gray-700">
                <tr>
                  <th className="p-3">Policial / OPM</th>
                  <th className="p-3">Material Cautelado</th>
                  <th className="p-3">Datas (Retirada ➔ Previsão Entrega)</th>
                  <th className="p-3 text-right">Status / Ação</th>
                </tr>
              </thead>
              <tbody>
                {displayedCautelasAtivas.map(c => {
                  const isLate = c.dataPrevistaDevolucao < hoje;
                  return (
                    <tr key={c.id} className="border-b hover:bg-gray-50 dark:bg-gray-700">
                      <td className="p-3">
                        <strong className="block text-gray-800 dark:text-gray-100 uppercase">{c.postoGraduacao} {c.nomeGuerra}</strong>
                        <span className="text-[10px] text-gray-500 dark:text-gray-400 uppercase">{c.matricula} • {c.opm}</span>
                      </td>
                      <td className="p-3">
                        <ul className="list-disc pl-4 text-xs font-semibold text-gray-700 dark:text-gray-300">
                          {(c.itensNomes || []).map((nome, i) => <li key={i}>{nome}</li>)}
                        </ul>
                      </td>
                      <td className="p-3 text-xs">
                        <div className="flex items-center text-gray-600 dark:text-gray-400 mb-1"><Calendar size={12} className="mr-1"/> {c.dataRetirada.split('-').reverse().join('/')}</div>
                        <div className={`flex items-center font-bold ${isLate ? 'text-red-600' : 'text-gray-800 dark:text-gray-100'}`}>➔ {c.dataPrevistaDevolucao.split('-').reverse().join('/')}</div>
                      </td>
                      <td className="p-3 text-right">
                        <span className={`inline-block px-2 py-1 rounded text-[10px] font-bold uppercase mb-2 ${isLate ? 'bg-red-100 text-red-700 border border-red-200' : 'bg-green-100 text-green-700'}`}>
                          {isLate ? 'ATRASADA' : 'NO PRAZO'}
                        </span>
                        <br/>
                        <button onClick={() => setDevolverData({
                          cautelaId: c.id,
                          itensIds: (c.itensSolicitados || []).map(i => i.id),
                          observacao: '',
                          armeiroPosto: userData?.posto || POSTOS_GRADUACOES[0],
                          armeiroMatricula: userData?.matricula || '',
                          armeiroNome: userData?.name || ''
                        })} className="bg-blue-600 text-white px-3 py-1.5 rounded shadow text-xs font-bold hover:bg-blue-700 transition">
                          Registrar Devolução
                        </button>
                      </td>
                    </tr>
                  )
                })}
                {displayedCautelasAtivas.length === 0 && <tr><td colSpan="4" className="p-8 text-center text-gray-500 dark:text-gray-400 italic">Nenhuma cautela ativa para este filtro.</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {aba === 'inventario' && (
          <div className="overflow-x-auto p-4">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="text-xs text-gray-500 dark:text-gray-400 uppercase bg-gray-100 dark:bg-gray-700">
                <tr>
                  <th className="p-3 cursor-pointer hover:bg-gray-200 transition" onClick={() => toggleInvSort('categoria')}>
                    Categoria / Tipo {invSortKey === 'categoria' && (invSortOrder === 'asc' ? <ArrowUp size={12} className="inline ml-1"/> : <ArrowDown size={12} className="inline ml-1"/>)}
                  </th>
                  <th className="p-3 cursor-pointer hover:bg-gray-200 transition" onClick={() => toggleInvSort('marca')}>
                    Marca / Modelo / Calibre {invSortKey === 'marca' && (invSortOrder === 'asc' ? <ArrowUp size={12} className="inline ml-1"/> : <ArrowDown size={12} className="inline ml-1"/>)}
                  </th>
                  <th className="p-3 cursor-pointer hover:bg-gray-200 transition" onClick={() => toggleInvSort('numeroSerie')}>
                    NS / Lote / Validade {invSortKey === 'numeroSerie' && (invSortOrder === 'asc' ? <ArrowUp size={12} className="inline ml-1"/> : <ArrowDown size={12} className="inline ml-1"/>)}
                  </th>
                  <th className="p-3 cursor-pointer hover:bg-gray-200 transition" onClick={() => toggleInvSort('quantidadeTotal')}>
                    Quantidade {invSortKey === 'quantidadeTotal' && (invSortOrder === 'asc' ? <ArrowUp size={12} className="inline ml-1"/> : <ArrowDown size={12} className="inline ml-1"/>)}
                  </th>
                  <th className="p-3 cursor-pointer hover:bg-gray-200 transition" onClick={() => toggleInvSort('condicao')}>
                    Condição {invSortKey === 'condicao' && (invSortOrder === 'asc' ? <ArrowUp size={12} className="inline ml-1"/> : <ArrowDown size={12} className="inline ml-1"/>)}
                  </th>
                  <th className="p-3 cursor-pointer hover:bg-gray-200 transition" onClick={() => toggleInvSort('status')}>
                    Status {invSortKey === 'status' && (invSortOrder === 'asc' ? <ArrowUp size={12} className="inline ml-1"/> : <ArrowDown size={12} className="inline ml-1"/>)}
                  </th>
                  <th className="p-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {sortedInventario.map(m => (
                  <tr key={m.id} className="border-b hover:bg-gray-50 dark:bg-gray-700">
                    <td className="p-3">
                      <span className="text-[10px] text-blue-600 font-bold uppercase block">{m.categoria}</span>
                      <strong className="text-gray-800 dark:text-gray-100 uppercase">{m.tipo} {m.tamanho && `(Tam: ${m.tamanho})`}</strong>
                    </td>
                    <td className="p-3 text-xs uppercase text-gray-700 dark:text-gray-300">
                      {m.marca || '-'} {m.modelo ? `/ ${m.modelo}` : ''} <br/>
                      {m.calibre && <span className="font-bold text-gray-500 dark:text-gray-400">Cal: {m.calibre}</span>}
                    </td>
                    <td className="p-3 text-xs font-mono text-gray-600 dark:text-gray-400">
                      {m.numeroSerie ? `NS: ${m.numeroSerie}` : (m.lote ? `Lote: ${m.lote}` : 'S/ Registro')}
                      {m.dataValidade && <span className="block text-[10px] font-sans text-red-600 font-bold mt-1">Val: {m.dataValidade.split('-').reverse().join('/')}</span>}
                    </td>
                    <td className="p-3 text-xs font-semibold">
                      <div>Total: {getNumericValue(m.quantidadeTotal ?? m.quantidade, 1)}</div>
                      <div className="text-green-700">Disponível: {getMaterialAvailableQuantity(m)}</div>
                    </td>
                    <td className="p-3 text-xs font-semibold">{m.condicao}</td>
                    <td className="p-3">
                      <span className={`inline-block px-2 py-1 rounded text-[10px] font-bold uppercase w-max
                        ${getMaterialStatusLabel(m) === 'Disponível' ? 'bg-green-100 text-green-700' :
                          getMaterialStatusLabel(m) === 'Cautelado' ? 'bg-orange-100 text-orange-700' :
                          getMaterialStatusLabel(m) === 'Sem saldo' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-700'}`}>
                        {getMaterialStatusLabel(m)}
                      </span>
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <button onClick={() => { setEditingMaterial(m); setNovoMaterial({ ...m, quantidadeTotal: String(m.quantidadeTotal ?? m.quantidade ?? 1) }); setShowModal(true); }} className="text-blue-600 hover:bg-blue-50 p-2 rounded transition" title="Editar Material"><Edit size={16}/></button>
                      {isDev && <button onClick={() => { if(window.confirm('Deseja excluir permanentemente este material do inventário?')) onDeleteMaterial(m.id) }} className="text-red-500 hover:bg-red-50 p-2 rounded transition ml-1" title="Excluir Material"><Trash2 size={16}/></button>}
                    </td>
                  </tr>
                ))}
                {displayedInventario.length === 0 && <tr><td colSpan="7" className="p-8 text-center text-gray-500 dark:text-gray-400 italic">Nenhum material encontrado.</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {aba === 'historico' && (
          <div className="p-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-700 dark:text-gray-300">Histórico de Movimentações</h3>
              <button onClick={exportCautelasCSV} className="bg-[#004b23] text-white px-4 py-2 rounded-lg flex items-center text-xs font-bold hover:bg-green-800 shadow transition">
                <Download size={16} className="mr-2"/> Exportar Relatório (Excel)
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="text-xs text-gray-500 dark:text-gray-400 uppercase bg-gray-100 dark:bg-gray-700">
                  <tr>
                    <th className="p-3">Policial / OPM</th>
                    <th className="p-3 min-w-[200px]">Materiais & Observações</th>
                    <th className="p-3">Retirada ➔ Previsão Entrega</th>
                    <th className="p-3 text-right">Situação / Devolução</th>
                    {isDev && <th className="p-3 text-right">Ações</th>}
                  </tr>
                </thead>
                <tbody>
                  {cautelas.map(c => (
                    <tr key={c.id} className={`border-b hover:bg-gray-50 dark:bg-gray-700 ${c.status === 'Devolvida' ? 'opacity-80' : ''}`}>
                      <td className="p-3">
                        <strong className="block text-gray-800 dark:text-gray-100 uppercase">{c.postoGraduacao} {c.nomeGuerra}</strong>
                        <span className="text-[10px] text-gray-500 dark:text-gray-400 uppercase">{c.matricula} • {c.opm}</span>
                      </td>
                      <td className="p-3">
                        <ul className="list-disc pl-4 text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                          {(c.itensNomes || []).map((nome, i) => <li key={i}>{nome}</li>)}
                        </ul>
                        {c.motivoRejeicao && (
                          <div className="mt-1 bg-red-50 border border-red-200 text-red-800 p-1.5 rounded text-[10px] font-medium italic">
                            <strong className="block text-[9px] uppercase">Motivo da rejeição:</strong>
                            {c.motivoRejeicao}
                          </div>
                        )}
                        {c.observacaoDevolucao && (
                          <div className="mt-1 bg-yellow-50 border border-yellow-200 text-yellow-800 p-1.5 rounded text-[10px] font-medium italic">
                            <strong className="block text-[9px] uppercase">Observação na Devolução:</strong>
                            {c.observacaoDevolucao}
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-xs">
                        <div className="text-gray-600 dark:text-gray-400 mb-1">
                          {c.dataRetirada.split('-').reverse().join('/')} <br/>
                          {c.armeiroEntregante && <span className="text-[9px] font-bold text-blue-600 uppercase">Entregue por: {c.armeiroEntregante?.posto} {c.armeiroEntregante?.nome}</span>}
                          {!c.armeiroEntregante && c.requestedArmeiro && <span className="text-[9px] font-bold text-yellow-700 uppercase">Armeiro designado: {c.requestedArmeiro?.posto} {c.requestedArmeiro?.nome}</span>}
                        </div>
                        <div className="text-gray-500 dark:text-gray-400 text-[10px]">Prev: {c.dataPrevistaDevolucao.split('-').reverse().join('/')}</div>
                      </td>
                      <td className="p-3 text-right">
                        <span className={`inline-block px-2 py-1 rounded text-[10px] font-bold uppercase mb-1 ${c.status === 'Devolvida' ? 'bg-gray-200 text-gray-700 dark:text-gray-300' : c.status === 'Rejeitada' ? 'bg-red-100 text-red-700' : c.status === 'Pendente' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-700'}`}>
                          {c.status}
                        </span>
                        {c.status === 'Devolvida' && c.dataDevolucao && (
                          <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-1 font-bold">
                            Devolvido em:<br/> {new Date(c.dataDevolucao).toLocaleDateString()}<br/>
                            <span className="text-[9px] font-bold text-indigo-600 uppercase mt-1 block">Rec. por: {c.armeiroRecebedor?.posto} {c.armeiroRecebedor?.nome}</span>
                          </div>
                        )}
                      </td>
                      {isDev && (
                        <td className="p-3 text-right align-top">
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm('Deseja apagar permanentemente esta movimentação do histórico geral?')) {
                                onDeleteCautelaHistory(c.id);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-3 py-2 text-[11px] font-bold uppercase text-red-700 hover:bg-red-100 transition"
                            title="Apagar movimentação"
                          >
                            <Trash2 size={14} /> Apagar
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                  {cautelas.length === 0 && <tr><td colSpan={isDev ? 5 : 4} className="p-8 text-center text-gray-500 dark:text-gray-400 italic">O histórico está vazio.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden">
            <div className="bg-[#004b23] text-white p-4 flex justify-between items-center">
              <h2 className="font-bold text-lg flex items-center"><Plus className="mr-2"/> {editingMaterial ? 'Editar Material' : 'Cadastrar Novo Material'}</h2>
              <button onClick={() => {setShowModal(false); setEditingMaterial(null);}} className="hover:bg-green-800 p-1 rounded transition"><XCircle size={24}/></button>
            </div>
            <form onSubmit={handleAddSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Categoria do Material</label>
                  <select className="w-full p-2 border rounded font-bold text-[#004b23] bg-gray-50 dark:bg-gray-700" value={novoMaterial.categoria} onChange={e=>setNovoMaterial({...novoMaterial, categoria: e.target.value})}>
                    <option value="">Selecione</option>
                    {CATEGORIAS_MATERIAL.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Tipo de Item</label>
                  <input required type="text" className="w-full p-2 border rounded uppercase font-bold focus:ring-2 focus:ring-[#004b23]" value={novoMaterial.tipo} onChange={e=>setNovoMaterial({...novoMaterial, tipo: e.target.value.toUpperCase()})} />
                </div>

                {(novoMaterial.categoria === 'Armamento' || novoMaterial.categoria === 'Equipamento (Colete)' || novoMaterial.categoria === 'Acessórios') && (
                  <>
                    <div><label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Marca</label><input type="text" className="w-full p-2 border rounded uppercase" value={novoMaterial.marca} onChange={e=>setNovoMaterial({...novoMaterial, marca: e.target.value.toUpperCase()})} /></div>
                    <div><label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Modelo</label><input type="text" className="w-full p-2 border rounded uppercase" value={novoMaterial.modelo} onChange={e=>setNovoMaterial({...novoMaterial, modelo: e.target.value.toUpperCase()})} /></div>
                    <div><label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Nº de Série / Patrimônio</label><input type="text" className="w-full p-2 border rounded uppercase font-mono" value={novoMaterial.numeroSerie} onChange={e=>setNovoMaterial({...novoMaterial, numeroSerie: e.target.value.toUpperCase()})} /></div>
                  </>
                )}

                {(novoMaterial.categoria === 'Armamento' || novoMaterial.categoria === 'Munição') && (
                  <div><label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Calibre</label><input type="text" className="w-full p-2 border rounded uppercase" value={novoMaterial.calibre} onChange={e=>setNovoMaterial({...novoMaterial, calibre: e.target.value.toUpperCase()})} placeholder="Ex: .40, 9MM, 5.56" /></div>
                )}

                {novoMaterial.categoria === 'Munição' && (
                  <>
                    <div><label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Lote</label><input type="text" className="w-full p-2 border rounded uppercase font-mono" value={novoMaterial.lote} onChange={e=>setNovoMaterial({...novoMaterial, lote: e.target.value.toUpperCase()})} /></div>
                    <div><label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Data de Validade</label><input type="date" className="w-full p-2 border rounded" value={novoMaterial.dataValidade} onChange={e=>setNovoMaterial({...novoMaterial, dataValidade: e.target.value})} /></div>
                  </>
                )}

                {novoMaterial.categoria === 'Equipamento (Colete)' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Tamanho (Coletes)</label>
                      <select className="w-full p-2 border rounded uppercase" value={novoMaterial.tamanho} onChange={e=>setNovoMaterial({...novoMaterial, tamanho: e.target.value})}>
                        <option value="">Selecione</option><option value="P">P</option><option value="M">M</option><option value="G">G</option><option value="GG">GG</option>
                      </select>
                    </div>
                    <div><label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Data de Validade (Nível Balístico)</label><input type="date" className="w-full p-2 border rounded" value={novoMaterial.dataValidade} onChange={e=>setNovoMaterial({...novoMaterial, dataValidade: e.target.value})} /></div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Quantidade</label>
                  <input type="number" min="1" className="w-full p-2 border rounded" value={novoMaterial.quantidadeTotal} onChange={e=>setNovoMaterial({...novoMaterial, quantidadeTotal: sanitizeNumericInput(e.target.value)})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Condição Inicial</label>
                  <select className="w-full p-2 border rounded" value={novoMaterial.condicao} onChange={e=>setNovoMaterial({...novoMaterial, condicao: e.target.value})}>
                    <option value="Novo">Novo</option>
                    <option value="Bom">Bom</option>
                    <option value="Desgastado">Desgastado</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Status Base</label>
                  <select className="w-full p-2 border rounded" value={novoMaterial.status} onChange={e=>setNovoMaterial({...novoMaterial, status: e.target.value})}>
                    <option value="Disponível">Disponível</option>
                    <option value="Manutenção">Manutenção</option>
                    <option value="Baixado">Baixado</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Observações do Material (Opcional)</label>
                  <textarea className="w-full p-2 border rounded uppercase" rows="2" placeholder="Adicione qualquer detalhe extra sobre o material..." value={novoMaterial.observacao || ''} onChange={e=>setNovoMaterial({...novoMaterial, observacao: e.target.value.toUpperCase()})}></textarea>
                </div>
              </div>

              <div className="flex space-x-3 pt-6 border-t border-gray-200 dark:border-gray-700">
                <button type="button" onClick={() => {setShowModal(false); setEditingMaterial(null);}} className="flex-1 bg-gray-200 text-gray-800 dark:text-gray-100 font-bold py-3 rounded-lg hover:bg-gray-300 transition">Cancelar</button>
                <button type="submit" className="flex-1 bg-[#ffb703] text-[#004b23] font-bold py-3 rounded-lg hover:bg-yellow-400 transition shadow text-lg">{editingMaterial ? 'Salvar Alterações' : 'Salvar no Inventário'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {devolverData && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-blue-900 mb-2 border-b pb-2 flex items-center"><CheckCircle className="mr-2"/> Registrar Devolução</h3>
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <label className="block text-xs font-bold text-blue-900 mb-2 uppercase">Dados do Armeiro (Recebedor)</label>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-1">
                  <select className="w-full p-2 border rounded text-xs font-bold uppercase" value={devolverData.armeiroPosto} onChange={e => setDevolverData({...devolverData, armeiroPosto: e.target.value})}>
                    {POSTOS_GRADUACOES.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="col-span-1">
                  <input type="text" placeholder="Numeral" className="w-full p-2 border rounded text-xs uppercase" value={devolverData.armeiroMatricula} onChange={e => setDevolverData({...devolverData, armeiroMatricula: e.target.value})} />
                </div>
                <div className="col-span-1">
                  <input type="text" placeholder="Guerra" className="w-full p-2 border rounded text-xs uppercase font-bold" value={devolverData.armeiroNome} onChange={e => setDevolverData({...devolverData, armeiroNome: e.target.value.toUpperCase()})} />
                </div>
              </div>
            </div>

            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2 font-medium">Observações ou Avarias (Opcional):</p>
            <textarea
              className="w-full p-3 border rounded-lg uppercase mb-4 focus:ring-2 focus:ring-blue-500 bg-gray-50 dark:bg-gray-700"
              rows="3"
              placeholder="Ex: MATERIAL DEVOLVIDO COM ALTERAÇÃO..."
              value={devolverData.observacao}
              onChange={e => setDevolverData({...devolverData, observacao: e.target.value.toUpperCase()})}
            ></textarea>

            <div className="flex justify-end space-x-3 border-t pt-3">
              <button onClick={() => setDevolverData(null)} className="px-4 py-2 bg-gray-200 text-gray-800 dark:text-gray-100 font-bold rounded-lg hover:bg-gray-300">Cancelar</button>
              <button onClick={() => {
                if (!devolverData.armeiroMatricula || !devolverData.armeiroNome) return showToast("Identifique o armeiro recebedor.", "error");
                onDevolver(devolverData.cautelaId, devolverData.itensIds, devolverData.observacao, {
                  posto: devolverData.armeiroPosto,
                  matricula: devolverData.armeiroMatricula,
                  nome: devolverData.armeiroNome
                });
                setDevolverData(null);
              }} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow">Confirmar Devolução</button>
            </div>
          </div>
        </div>
      )}

      {rejeicaoData && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-red-900 mb-2 border-b pb-2">Rejeitar solicitação</h3>
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Motivo da não entrega</label>
            <textarea className="w-full p-3 border rounded-lg uppercase mb-4 bg-gray-50 dark:bg-gray-700" rows="4" value={rejeicaoData.motivo} onChange={e => setRejeicaoData({ ...rejeicaoData, motivo: e.target.value.toUpperCase() })} />
            <div className="flex justify-end gap-3">
              <button onClick={() => setRejeicaoData(null)} className="px-4 py-2 bg-gray-200 text-gray-800 dark:text-gray-100 font-bold rounded-lg hover:bg-gray-300">Cancelar</button>
              <button onClick={() => {
                if (!rejeicaoData.motivo) return showToast("Informe o motivo da rejeição.", "error");
                onRejectCautela(rejeicaoData.cautelaId, rejeicaoData.motivo, { posto: userData?.posto, matricula: userData?.matricula, nome: userData?.name });
                setRejeicaoData(null);
              }} className="px-4 py-2 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 shadow">Confirmar rejeição</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
