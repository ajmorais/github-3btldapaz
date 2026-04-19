import React, { useState } from 'react';
import { Briefcase, Users, Shield, Package, Plus, Trash2 } from 'lucide-react';
import { POSTOS_GRADUACOES } from '../../constants/serviceConstants';
import { OPMS } from '../../constants/fleet';
import { CATEGORIAS_MATERIAL } from '../../constants/materials';
import { getTodayFortalezaStr } from '../../utils/dateUtils';
import {
  getMaterialAvailableQuantity,
  isBulkMaterial,
  buildMaterialDisplayName,
  getNumericValue,
  sanitizeNumericInput,
} from '../../rules/materialRules';

export default function UserCautelaForm({ materiais, usersDb, onSave, userData, setView, showToast }) {
  const armeirosDisponiveis = (usersDb || []).filter(u => u.status === 'Ativo' && u.role === 'armeiro');
  const [formData, setFormData] = useState({
    dataRetirada: getTodayFortalezaStr(),
    dataPrevistaDevolucao: getTodayFortalezaStr(),
    postoGraduacao: userData?.posto || '',
    matricula: userData?.matricula || '',
    numero: '',
    nomeGuerra: userData?.name || '',
    opm: '',
    armeiroSelecionadoId: ''
  });

  const [itensSelecionados, setItensSelecionados] = useState([]);
  const [catSelecionada, setCatSelecionada] = useState('');
  const [materialSelecionadoId, setMaterialSelecionadoId] = useState('');
  const [quantidadeSolicitada, setQuantidadeSolicitada] = useState('1');

  const materiaisDisponiveis = materiais.filter(m => getMaterialAvailableQuantity(m) > 0 && m.status !== 'Manutenção' && m.status !== 'Baixado');
  const armeiroSelecionado = armeirosDisponiveis.find(item => item.id === formData.armeiroSelecionadoId || item.matricula === formData.armeiroSelecionadoId);

  const adicionarItem = () => {
    if (!materialSelecionadoId) return;
    const item = materiaisDisponiveis.find(m => m.id === materialSelecionadoId);
    if (!item) return;

    if (itensSelecionados.find(i => i.id === item.id)) {
      return showToast("Este item já foi adicionado à lista.", "error");
    }

    const qtd = Math.max(1, getNumericValue(quantidadeSolicitada, 1));
    const saldo = getMaterialAvailableQuantity(item);
    if (qtd > saldo) return showToast(`Quantidade indisponível. Saldo atual: ${saldo}.`, "error");

    setItensSelecionados([...itensSelecionados, { ...item, quantidadeSolicitada: qtd }]);
    setMaterialSelecionadoId('');
    setQuantidadeSolicitada('1');
  };

  const removerItem = (id) => {
    setItensSelecionados(itensSelecionados.filter(i => i.id !== id));
  };

  const atualizarQuantidadeItem = (id, value) => {
    setItensSelecionados(prev => prev.map(item => {
      if (item.id !== id) return item;
      const saldo = getMaterialAvailableQuantity(item);
      const qtd = Math.max(1, Math.min(saldo, getNumericValue(value, 1)));
      return { ...item, quantidadeSolicitada: qtd };
    }));
  };

  const handleSubmit = () => {
    if (itensSelecionados.length === 0) return showToast("Adicione pelo menos um item à cautela.", "error");
    if (!formData.dataRetirada || !formData.dataPrevistaDevolucao) return showToast("Datas obrigatórias.", "error");
    if (!armeiroSelecionado) return showToast("Selecione o armeiro responsável pela análise.", "error");

    const cautelaData = {
      ...formData,
      requestedArmeiro: {
        posto: armeiroSelecionado.posto,
        matricula: armeiroSelecionado.matricula,
        nome: armeiroSelecionado.name
      },
      itensNomes: itensSelecionados.map(i => buildMaterialDisplayName(i, i.quantidadeSolicitada)),
      itensIds: itensSelecionados.map(i => i.id)
    };

    onSave(cautelaData, itensSelecionados);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="bg-[#004b23] text-white p-6 rounded-t-xl flex justify-between items-center shadow-lg">
        <div>
          <h2 className="text-2xl font-bold">Nova Cautela de Material</h2>
          <p className="text-green-200 text-sm">Solicite armamentos, munições e equipamentos para análise do armeiro.</p>
        </div>
        <Briefcase size={40} className="text-[#ffb703] opacity-80" />
      </div>

      <div className="bg-white dark:bg-gray-800 p-6 shadow-md rounded-b-xl border border-gray-200 dark:border-gray-700 space-y-6">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-900">
          <strong>Fluxo da cautela:</strong> o policial solicita, o armeiro responsável analisa e somente após a aprovação o material é liberado.
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-b pb-6">
          <div>
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Data da Retirada</label>
            <input type="date" required className="w-full p-2 border rounded font-bold text-gray-800 dark:text-gray-100" value={formData.dataRetirada} onChange={e=>setFormData({...formData, dataRetirada: e.target.value})} />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Data Prevista p/ Devolução</label>
            <input type="date" required className="w-full p-2 border rounded font-bold text-red-700 bg-red-50 border-red-200" value={formData.dataPrevistaDevolucao} onChange={e=>setFormData({...formData, dataPrevistaDevolucao: e.target.value})} />
            <span className="text-[10px] text-red-600 font-semibold mt-1 inline-block">Será considerado atraso a partir do dia seguinte a esta data.</span>
          </div>
        </div>

        <div>
          <h3 className="font-bold text-gray-700 dark:text-gray-300 mb-3 border-b pb-2 flex items-center"><Users size={16} className="mr-2"/> Dados do Policial</h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 bg-gray-50 dark:bg-gray-700 p-4 rounded-lg border">
            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Posto/Grad</label>
              <select className="w-full p-2 border rounded font-bold uppercase" value={formData.postoGraduacao} onChange={e=>setFormData({...formData, postoGraduacao: e.target.value})}>
                <option value="">Selecione</option>{POSTOS_GRADUACOES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Matrícula</label>
              <input type="text" className="w-full p-2 border rounded uppercase" value={formData.matricula} onChange={e=>setFormData({...formData, matricula: e.target.value})} />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Número</label>
              <input type="text" className="w-full p-2 border rounded uppercase" value={formData.numero} onChange={e=>setFormData({...formData, numero: e.target.value})} />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Nome de Guerra</label>
              <input type="text" className="w-full p-2 border rounded uppercase font-bold" value={formData.nomeGuerra} onChange={e=>setFormData({...formData, nomeGuerra: e.target.value.toUpperCase()})} />
            </div>
            <div className="md:col-span-5">
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">OPM do Policial</label>
              <select className="w-full p-2 border rounded uppercase" value={formData.opm} onChange={e=>setFormData({...formData, opm: e.target.value})}>
                <option value="">Selecione</option>{OPMS.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div>
          <h3 className="font-bold text-gray-700 dark:text-gray-300 mb-3 border-b pb-2 flex items-center"><Shield size={16} className="mr-2"/> Armeiro Responsável pela Análise</h3>
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Armeiro</label>
            <select className="w-full p-2 border rounded font-bold uppercase focus:ring-2 focus:ring-blue-500" value={formData.armeiroSelecionadoId} onChange={e=>setFormData({...formData, armeiroSelecionadoId: e.target.value})}>
              <option value="">Selecione</option>
              {armeirosDisponiveis.map(armeiro => (
                <option key={armeiro.id} value={armeiro.id}>{armeiro.posto} {armeiro.name} - MAT {armeiro.matricula}</option>
              ))}
            </select>
            {armeirosDisponiveis.length === 0 && <p className="text-xs text-red-700 font-bold mt-2">Nenhum usuário com perfil de armeiro foi encontrado no sistema.</p>}
          </div>
        </div>

        <div>
          <h3 className="font-bold text-gray-700 dark:text-gray-300 mb-3 border-b pb-2 flex items-center"><Package size={16} className="mr-2"/> Seleção de Materiais</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Categoria</label>
              <select className="w-full p-2 border border-blue-200 rounded uppercase bg-blue-50" value={catSelecionada} onChange={e => { setCatSelecionada(e.target.value); setMaterialSelecionadoId(''); }}>
                <option value="">Selecione</option>
                {CATEGORIAS_MATERIAL.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Item Disponível</label>
              <select className="w-full p-2 border rounded font-bold uppercase disabled:bg-gray-100 dark:bg-gray-700" disabled={!catSelecionada} value={materialSelecionadoId} onChange={e=>setMaterialSelecionadoId(e.target.value)}>
                <option value="">Selecione</option>
                {materiaisDisponiveis.filter(m => m.categoria === catSelecionada).map(m => (
                  <option key={m.id} value={m.id}>{buildMaterialDisplayName(m)} {isBulkMaterial(m) ? `(SALDO: ${getMaterialAvailableQuantity(m)})` : ''}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Quantidade</label>
              <div className="flex space-x-2">
                <input type="number" min="1" className="w-full p-2 border rounded" value={quantidadeSolicitada} onChange={e=>setQuantidadeSolicitada(sanitizeNumericInput(e.target.value) || '1')} />
                <button type="button" onClick={adicionarItem} className="bg-blue-600 text-white px-4 rounded font-bold hover:bg-blue-700 shadow flex items-center transition">
                  <Plus size={18}/>
                </button>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg border min-h-[100px] p-2 space-y-2">
            {itensSelecionados.length === 0 && <p className="text-center text-gray-400 italic text-sm mt-6">Nenhum material adicionado à solicitação.</p>}
            {itensSelecionados.map((item, idx) => (
              <div key={idx} className="bg-white dark:bg-gray-800 p-3 rounded border border-gray-200 dark:border-gray-700 shadow-sm space-y-2">
                <div className="flex justify-between items-start gap-3">
                  <div>
                    <span className="text-[10px] text-blue-600 font-bold uppercase">{item.categoria}</span>
                    <p className="font-bold text-gray-800 dark:text-gray-100 text-sm uppercase">{item.tipo} {item.marca} {item.modelo}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">NS/Lote: <strong>{item.numeroSerie || item.lote || 'N/A'}</strong></p>
                    {isBulkMaterial(item) && <p className="text-xs text-green-700 font-bold">Saldo disponível: {getMaterialAvailableQuantity(item)}</p>}
                  </div>
                  <button type="button" onClick={() => removerItem(item.id)} className="text-red-500 hover:bg-red-100 p-1 rounded"><Trash2 size={16}/></button>
                </div>
                <div className="max-w-[180px]">
                  <label className="block text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Quantidade solicitada</label>
                  <input type="number" min="1" max={getMaterialAvailableQuantity(item)} className="w-full p-2 border rounded" value={item.quantidadeSolicitada} onChange={e=>atualizarQuantidadeItem(item.id, e.target.value)} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t pt-4">
          <button type="button" onClick={() => setView('user_check')} className="bg-gray-200 text-gray-800 dark:text-gray-100 font-bold py-3 px-5 rounded-lg hover:bg-gray-300 transition">Cancelar</button>
          <button type="button" onClick={handleSubmit} className="bg-[#ffb703] text-[#004b23] font-bold py-3 px-5 rounded-lg hover:bg-yellow-400 transition shadow">Enviar solicitação</button>
        </div>
      </div>
    </div>
  );
}
