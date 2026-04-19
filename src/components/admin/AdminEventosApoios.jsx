import React, { useState } from 'react';
import { AREAS_POR_OPM } from '../../constants/areas';
import { getTodayFortalezaStr } from '../../utils/dateUtils';
import { getAreaOptionsByOpm } from '../../rules/areaRules';

export default function AdminEventosApoios({ eventos = [], onSave, onDelete, showToast }) {
  const [formData, setFormData] = useState({
    dataInicial: getTodayFortalezaStr(),
    dataFinal: getTodayFortalezaStr(),
    nomeEvento: '',
    horaInicial: '',
    horaFinal: '',
    naturezaEvento: '',
    municipio: '',
    endereco: '',
    areasMarcadas: [],
    anexo: null,
  });
  const [saving, setSaving] = useState(false);

  const toggleArea = (opm, areaObj) => {
    setFormData(prev => {
      const exists = prev.areasMarcadas.find(item => item.opm === opm && item.areaLabel === areaObj.label);
      return {
        ...prev,
        areasMarcadas: exists
          ? prev.areasMarcadas.filter(item => !(item.opm === opm && item.areaLabel === areaObj.label))
          : [...prev.areasMarcadas, { opm, areaLabel: areaObj.label, bairrosSelecionados: [] }]
      };
    });
  };

  const toggleBairroEvento = (opm, areaLabel, bairro) => {
    setFormData(prev => ({
      ...prev,
      areasMarcadas: prev.areasMarcadas.map(item => {
        if (item.opm !== opm || item.areaLabel !== areaLabel) return item;
        const lista = Array.isArray(item.bairrosSelecionados) ? item.bairrosSelecionados : [];
        return {
          ...item,
          bairrosSelecionados: lista.includes(bairro) ? lista.filter(b => b !== bairro) : [...lista, bairro]
        };
      })
    }));
  };

  const markAllBairrosEvento = (opm, areaObj) => {
    setFormData(prev => ({
      ...prev,
      areasMarcadas: prev.areasMarcadas.map(item =>
        item.opm === opm && item.areaLabel === areaObj.label
          ? { ...item, bairrosSelecionados: [...(areaObj.bairros || [])] }
          : item
      )
    }));
  };

  const clearBairrosEvento = (opm, areaObj) => {
    setFormData(prev => ({
      ...prev,
      areasMarcadas: prev.areasMarcadas.map(item =>
        item.opm === opm && item.areaLabel === areaObj.label
          ? { ...item, bairrosSelecionados: [] }
          : item
      )
    }));
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = evt => setFormData(prev => ({ ...prev, anexo: { name: file.name, type: file.type, url: evt.target.result } }));
    reader.readAsDataURL(file);
  };

  const submitForm = async (e) => {
    e.preventDefault();
    if (!formData.nomeEvento || !formData.dataInicial || !formData.dataFinal || !formData.horaInicial || !formData.horaFinal || !formData.municipio || !formData.endereco) {
      return showToast('Preencha os campos obrigatórios do evento.', 'error');
    }
    if (formData.areasMarcadas.length === 0) return showToast('Marque ao menos uma área do sistema para o evento.', 'error');
    setSaving(true);
    const ok = await onSave(formData);
    if (ok) {
      setFormData({ dataInicial: getTodayFortalezaStr(), dataFinal: getTodayFortalezaStr(), nomeEvento: '', horaInicial: '', horaFinal: '', naturezaEvento: '', municipio: '', endereco: '', areasMarcadas: [], anexo: null });
    }
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Eventos e Apoios</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">Cadastre eventos ativos por área e selecione apenas os bairros necessários dentro de cada área.</p>
      </div>
      <form onSubmit={submitForm} className="bg-white dark:bg-gray-800 rounded-2xl border shadow-sm p-5 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div><label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1">Data inicial</label><input type="date" className="w-full p-2 border rounded-lg" value={formData.dataInicial} onChange={e => setFormData(prev => ({ ...prev, dataInicial: e.target.value }))} /></div>
          <div><label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1">Data final</label><input type="date" className="w-full p-2 border rounded-lg" value={formData.dataFinal} onChange={e => setFormData(prev => ({ ...prev, dataFinal: e.target.value }))} /></div>
          <div><label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1">Horário de início</label><input type="time" className="w-full p-2 border rounded-lg" value={formData.horaInicial} onChange={e => setFormData(prev => ({ ...prev, horaInicial: e.target.value }))} /></div>
          <div><label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1">Horário de término</label><input type="time" className="w-full p-2 border rounded-lg" value={formData.horaFinal} onChange={e => setFormData(prev => ({ ...prev, horaFinal: e.target.value }))} /></div>
          <div className="md:col-span-2"><label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1">Nome do evento</label><input type="text" className="w-full p-2 border rounded-lg uppercase" value={formData.nomeEvento} onChange={e => setFormData(prev => ({ ...prev, nomeEvento: e.target.value.toUpperCase() }))} /></div>
          <div><label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1">Natureza do evento</label><input type="text" className="w-full p-2 border rounded-lg uppercase" value={formData.naturezaEvento} onChange={e => setFormData(prev => ({ ...prev, naturezaEvento: e.target.value.toUpperCase() }))} /></div>
          <div><label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1">Município</label><input type="text" className="w-full p-2 border rounded-lg uppercase" value={formData.municipio} onChange={e => setFormData(prev => ({ ...prev, municipio: e.target.value.toUpperCase() }))} /></div>
          <div className="md:col-span-3"><label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1">Endereço</label><input type="text" className="w-full p-2 border rounded-lg uppercase" value={formData.endereco} onChange={e => setFormData(prev => ({ ...prev, endereco: e.target.value.toUpperCase() }))} /></div>
          <div><label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1">Anexo</label><input type="file" className="w-full p-2 border rounded-lg bg-white dark:bg-gray-800" onChange={handleFileUpload} /></div>
        </div>

        <div className="space-y-4 border-t pt-4">
          <div>
            <h3 className="text-sm font-black uppercase text-gray-700 dark:text-gray-300">Áreas marcadas no sistema</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">Marque a área e, dentro dela, somente os bairros necessários.</p>
          </div>
          {Object.keys(AREAS_POR_OPM).map(opm => (
            <div key={opm} className="border rounded-xl p-4 bg-gray-50 dark:bg-gray-700 space-y-3">
              <h4 className="font-bold text-[#004b23] text-sm uppercase">{opm}</h4>
              <div className="space-y-3">
                {getAreaOptionsByOpm(opm).map(areaObj => {
                  const selected = formData.areasMarcadas.find(item => item.opm === opm && item.areaLabel === areaObj.label);
                  return (
                    <div key={`${opm}-${areaObj.label}`} className="bg-white dark:bg-gray-800 border rounded-lg p-3 space-y-3">
                      <label className="flex items-start gap-2 text-sm font-semibold text-gray-800 dark:text-gray-100">
                        <input type="checkbox" className="mt-1 accent-[#004b23]" checked={!!selected} onChange={() => toggleArea(opm, areaObj)} />
                        <span>{areaObj.label}</span>
                      </label>
                      {!!selected && areaObj.bairros.length > 0 && (
                        <div className="border rounded-lg p-3 bg-gray-50 dark:bg-gray-700">
                          <div className="flex items-center justify-between mb-2 gap-2">
                            <span className="text-[11px] font-bold uppercase text-gray-600 dark:text-gray-400">Bairros dentro desta área</span>
                            <div className="flex gap-2">
                              <button type="button" onClick={() => markAllBairrosEvento(opm, areaObj)} className="text-[10px] font-bold text-blue-700 hover:underline">Marcar todos</button>
                              <button type="button" onClick={() => clearBairrosEvento(opm, areaObj)} className="text-[10px] font-bold text-red-600 hover:underline">Limpar</button>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {areaObj.bairros.map(bairro => (
                              <label key={bairro} className="flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border rounded px-2 py-2">
                                <input type="checkbox" className="accent-[#004b23]" checked={(selected?.bairrosSelecionados || []).includes(bairro)} onChange={() => toggleBairroEvento(opm, areaObj.label, bairro)} />
                                <span>{bairro}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="bg-[#004b23] text-white font-bold px-5 py-2 rounded-lg hover:bg-green-800 disabled:opacity-50">
            {saving ? 'SALVANDO...' : 'Salvar evento'}
          </button>
        </div>
      </form>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b"><h3 className="font-bold text-gray-800 dark:text-gray-100">Eventos cadastrados</h3></div>
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-400 uppercase text-[11px]">
              <tr>
                <th className="p-3 text-left">Período</th>
                <th className="p-3 text-left">Evento</th>
                <th className="p-3 text-left">Município</th>
                <th className="p-3 text-left">Endereço</th>
                <th className="p-3 text-left">Áreas</th>
                <th className="p-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {eventos.map(evento => (
                <tr key={evento.id} className="border-t align-top">
                  <td className="p-3 text-xs font-semibold">{evento.dataInicial} a {evento.dataFinal}<div className="text-[11px] text-gray-500 dark:text-gray-400">{evento.horaInicial} - {evento.horaFinal}</div></td>
                  <td className="p-3"><div className="font-bold text-[#004b23]">{evento.nomeEvento}</div><div className="text-xs text-gray-500 dark:text-gray-400">{evento.naturezaEvento || '-'}</div></td>
                  <td className="p-3">{evento.municipio || '-'}</td>
                  <td className="p-3 text-xs">{evento.endereco || '-'}</td>
                  <td className="p-3 text-xs">{(evento.areasMarcadas || []).map(item => `${item.opm} / ${item.areaLabel}${item.bairrosSelecionados?.length ? `: ${item.bairrosSelecionados.join(', ')}` : ''}`).join(' | ') || '-'}</td>
                  <td className="p-3 text-right"><button type="button" onClick={() => { if (window.confirm('Excluir este evento?')) onDelete(evento.id); }} className="text-red-600 font-bold hover:underline">Excluir</button></td>
                </tr>
              ))}
              {eventos.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-gray-500 dark:text-gray-400">Nenhum evento cadastrado.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
