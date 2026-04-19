import React, { useState, useEffect, useMemo } from 'react';
import { Trash2, Plus, ArrowUp, CheckCircle, XCircle, Paperclip, Gavel, Crosshair, FileText, MapPin, ClipboardList } from 'lucide-react';
import { TURNOS } from '../../constants/serviceConstants';
import { MODALIDADES, OPMS } from '../../constants/fleet';
import { CIDADES_SERVICO, AREAS_POR_OPM } from '../../constants/areas';
import { NATUREZAS_OCORRENCIA, PROCEDIMENTOS } from '../../constants/ocorrencias';
import { getTodayFortalezaStr } from '../../utils/dateUtils';
import { formatMatricula, matriculasMatch } from '../../utils/stringUtils';
import { parseCoordinates } from '../../utils/geoUtils';
import { calculateOccurrenceDuration, getOccurrenceDefaultTeam } from '../../utils/serviceUtils';
import { getAreaOptionsByOpm, getAreaOptionByLabel, buildAreaAtuacao } from '../../rules/areaRules';
import { sanitizeNumericInput } from '../../rules/materialRules';
import FleetCardSelector from '../shared/FleetCardSelector';

export default function OcorrenciaForm({ userData, usersDb, efetivoPlanilha, viaturas, onSave, setView, showToast }) {
  const [step, setStep] = useState(1);

  const [formData, setFormData] = useState({
    dataOcorrencia: getTodayFortalezaStr(),
    horaInicial: '',
    horaFinal: '',
    turno: '',
    supervisor: '',
    opm: '',
    opmOutra: '',
    areaAtuacao: '',
    areaSelecionada: '',
    bairrosSelecionados: [],
    areaDigitada: '',
    local: '',
    coordenadas: '',
    municipio: '',
    municipioOutro: '',
    tipoPoliciamento: '',
    vtrId: '',
    prefixo: '',
    ht: '',
    mikeOcorrencia: '',
    equipe: getOccurrenceDefaultTeam('', userData),
    apoio: '',
    natureza: '',
    narrativa: '',
    materialApresentado: '',
    veiculos: '',
    armas: '',
    entorpecentes: '',
    valores: '',
    envolvidos: '',
    suspeitos: '',
    procedimento: '',
    procedimentoOutro: '',
    anexoProcedimento: null,
    capitulacao: '',
    situacaoConduzido: 'LIBERADO',
    situacaoConduzidoOutro: '',
    delegado: '',
    escrivao: '',
    comentarios: '',
    anexosGerais: []
  });

  const handleMatriculaChange = (id, val) => {
    let cleanVal = formatMatricula(val);
    setFormData(prev => {
      const newEquipe = prev.equipe.map(m => {
        if (m.id === id) {
          let novoNome = ''; let novoNomeComp = ''; let novoPosto = '';
          if (cleanVal) {
            const userDB = usersDb.find(u => matriculasMatch(u.matricula, cleanVal));
            if (userDB) { novoNome = userDB.name; novoNomeComp = userDB.nomeCompleto; novoPosto = userDB.posto; }
            else {
              const userSheet = (efetivoPlanilha || []).find(r => r[0] && matriculasMatch(String(r[0]).trim().toUpperCase(), cleanVal));
              if (userSheet) { novoPosto = userSheet[1] || ''; novoNomeComp = userSheet[2] || ''; novoNome = userSheet[3] || userSheet[2] || ''; }
            }
          }
          return { ...m, matricula: cleanVal, nome: novoNome, nomeCompleto: novoNomeComp, posto: novoPosto };
        }
        return m;
      });
      return { ...prev, equipe: newEquipe };
    });
  };

  const addPatrulheiro = () => {
    const num = formData.equipe.length + 1;
    setFormData(prev => ({
      ...prev,
      equipe: [...prev.equipe, { id: Date.now(), funcao: `PATRULHEIRO 0${num}`, matricula: '', nome: '', nomeCompleto: '', posto: '' }]
    }));
  };

  const removePatrulheiro = (id) => {
    setFormData(prev => ({ ...prev, equipe: prev.equipe.filter(m => m.id !== id) }));
  };

  const handleVtrSelect = (e) => {
    const v = (viaturas || []).find(v => v.id === e.target.value);
    if (v) setFormData({ ...formData, vtrId: v.id, prefixo: v.prefixo });
  };

  const handleGenericFileUpload = (e, field, isArray = false) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.type === 'application/pdf' && file.size > 400 * 1024) {
      return showToast("O arquivo PDF deve ter no máximo 400KB. Tire uma fotografia ao documento se o tamanho for superior.", "error");
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (file.type.startsWith('image/')) {
         const img = new Image();
         img.onload = () => {
           const canvas = document.createElement('canvas');
           const MAX_DIM = 600;
           let { width, height } = img;
           if (width > height) { if (width > MAX_DIM) { height *= MAX_DIM / width; width = MAX_DIM; } }
           else { if (height > MAX_DIM) { width *= MAX_DIM / height; height = MAX_DIM; } }
           canvas.width = width; canvas.height = height;
           const ctx = canvas.getContext('2d');
           ctx.drawImage(img, 0, 0, width, height);
           const compressedUrl = canvas.toDataURL('image/jpeg', 0.4);

           const fileData = { url: compressedUrl, type: file.type, name: file.name };
           if (isArray) {
             setFormData(prev => ({ ...prev, [field]: [...prev[field], fileData] }));
           } else {
             setFormData(prev => ({ ...prev, [field]: fileData }));
           }
         };
         img.src = event.target.result;
      } else {
         const fileData = { url: event.target.result, type: file.type, name: file.name };
         if (isArray) {
           setFormData(prev => ({ ...prev, [field]: [...prev[field], fileData] }));
         } else {
           setFormData(prev => ({ ...prev, [field]: fileData }));
         }
      }
    };
    reader.readAsDataURL(file);
  };

  const removeGenericFile = (field, indexToRemove = null) => {
    if (indexToRemove !== null) {
       setFormData(prev => ({ ...prev, [field]: prev[field].filter((_, idx) => idx !== indexToRemove) }));
    } else {
       setFormData(prev => ({ ...prev, [field]: null }));
    }
  };

  const toggleBairroSelecionado = (bairro) => {
    setFormData(prev => ({
      ...prev,
      bairrosSelecionados: prev.bairrosSelecionados.includes(bairro)
        ? prev.bairrosSelecionados.filter(item => item !== bairro)
        : [...prev.bairrosSelecionados, bairro]
    }));
  };

  const occurrenceDuration = useMemo(() => calculateOccurrenceDuration({
    dataOcorrencia: formData.dataOcorrencia,
    horaInicial: formData.horaInicial,
    horaFinal: formData.horaFinal
  }), [formData.dataOcorrencia, formData.horaInicial, formData.horaFinal]);

  useEffect(() => {
    setFormData(prev => {
      const equipeAtual = Array.isArray(prev.equipe) ? prev.equipe : [];
      const equipeBase = getOccurrenceDefaultTeam(prev.tipoPoliciamento, userData);
      const comandanteAtual = equipeAtual[0] || equipeBase[0];
      const isPeOuFixo = prev.tipoPoliciamento === 'POSTO FIXO' || prev.tipoPoliciamento === 'A PÉ';
      const demais = equipeAtual.slice(1).filter((m, idx) => !isPeOuFixo || m.funcao !== 'MOTORISTA');
      const equipeNormalizada = equipeBase.map((baseMembro, idx) => {
        if (idx === 0) return { ...baseMembro, ...comandanteAtual, funcao: 'COMANDANTE' };
        const candidato = demais[idx - 1] || baseMembro;
        return { ...baseMembro, ...candidato, funcao: baseMembro.funcao };
      });
      return {
        ...prev,
        equipe: equipeNormalizada,
        ...(isPeOuFixo ? { vtrId: '', prefixo: '', ht: '' } : {})
      };
    });
  }, [formData.tipoPoliciamento, userData]);

  const validateStep1AndGo = () => {
    const finalArea = buildAreaAtuacao(formData.opm, formData.areaSelecionada, formData.bairrosSelecionados, formData.areaDigitada);

    if (!formData.dataOcorrencia || !formData.horaInicial || !formData.horaFinal) return alert("Preencha Data e Horários.");
    if (!occurrenceDuration.valid) return alert(occurrenceDuration.message || "Duração da ocorrência inválida.");
    if (!formData.local || !formData.natureza) return alert("Preencha o Local e selecione a Natureza da Ocorrência (Principal).");
    if (formData.coordenadas && !parseCoordinates(formData.coordenadas)) return alert("Coordenadas inválidas. Use o formato: -3.6881, -40.3496");
    const areaSelecionadaObj = getAreaOptionByLabel(formData.opm, formData.areaSelecionada);
    if (areaSelecionadaObj && areaSelecionadaObj.bairros.length > 0 && formData.bairrosSelecionados.length === 0) {
      return alert("Selecione pelo menos um bairro da área de atuação.");
    }
    if (!finalArea) return alert("Preencha a Área de Atuação.");

    const memInvalidos = formData.equipe.filter(m => m.matricula && !m.nome && m.matricula !== 'DEV');
    if (memInvalidos.length > 0) {
        return alert(`Matrícula(s) não encontrada(s) na base de dados: ${memInvalidos.map(m => m.matricula).join(', ')}. Insira matrículas válidas ou deixe o campo em branco.`);
    }

    setFormData({...formData, areaAtuacao: finalArea.toUpperCase()});
    setStep(2);
  };

  const submitForm = () => {
    if (!formData.narrativa) return alert("A Narrativa da Ocorrência é obrigatória.");

    const coordenadasGeograficas = parseCoordinates(formData.coordenadas);

    onSave({
      ...formData,
      coordenadasGeograficas: coordenadasGeograficas || null,
      duracaoOcorrenciaMinutos: occurrenceDuration.totalMinutes,
      duracaoOcorrenciaHoras: occurrenceDuration.totalHours,
      duracaoOcorrenciaLabel: occurrenceDuration.label,
      dataHoraFinalCalculada: occurrenceDuration.end?.toISOString?.() || null,
      opm: formData.opm === 'OUTRA' ? formData.opmOutra : formData.opm,
      municipio: formData.municipio === 'OUTRA' ? formData.municipioOutro : formData.municipio,
      procedimento: formData.procedimento === 'OUTROS' ? formData.procedimentoOutro : formData.procedimento,
      situacaoConduzido: formData.situacaoConduzido === 'OUTRO' ? formData.situacaoConduzidoOutro.toUpperCase() : formData.situacaoConduzido,
      userId: userData?.matricula,
      userName: userData?.name,
    });
  };

  const motosLivres = (viaturas || []).filter(v => v.condicao !== 'Inoperante' && v.tipoVeiculo === 'MOTO');
  const carrosLivres = (viaturas || []).filter(v => v.condicao !== 'Inoperante' && v.tipoVeiculo !== 'MOTO');
  const occurrenceFleetType = formData.tipoPoliciamento === 'MOTOPATRULHAMENTO' ? 'MOTO' : 'CARRO';
  const occurrenceFleetOptions = occurrenceFleetType === 'MOTO' ? motosLivres : carrosLivres;
  const selectedAreaObj = getAreaOptionByLabel(formData.opm, formData.areaSelecionada);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="bg-indigo-900 text-white p-6 rounded-t-xl flex justify-between items-center shadow-lg">
        <div>
          <h2 className="text-2xl font-bold">PMCE - Relatório de Ocorrência Policial</h2>
          <p className="text-indigo-200 text-sm">Registo oficial de Produtividade Operacional.</p>
        </div>
        <ClipboardList size={40} className="text-[#ffb703] opacity-80" />
      </div>

      <div className="bg-white dark:bg-gray-800 p-6 shadow-md rounded-b-xl border border-gray-200 dark:border-gray-700">
        <div className="flex border-b mb-6 pb-4 overflow-x-auto text-sm">
          {['1. Dados Básicos', '2. Fatos e Desfechos'].map((s, i) => {
             const realIndex = i + 1;
             return (
              <button key={i} onClick={() => setStep(realIndex)} disabled={step < realIndex} className={`px-4 py-2 font-bold whitespace-nowrap ${step === realIndex ? 'text-indigo-900 border-b-4 border-[#ffb703]' : 'text-gray-400'}`}>
                {s}
              </button>
             );
          })}
        </div>

        {step === 1 && (
          <div className="space-y-6 animate-fadeIn">

            <div className="grid grid-cols-1 md:grid-cols-6 gap-4 bg-gray-50 dark:bg-gray-700 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">01. Data</label>
                <input type="date" required className="w-full p-2 border rounded font-bold text-indigo-900" value={formData.dataOcorrencia} onChange={e=>setFormData({...formData, dataOcorrencia: e.target.value})} />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">02. Hora Inicial</label>
                <input type="time" required className="w-full p-2 border rounded font-bold text-indigo-900" value={formData.horaInicial} onChange={e=>setFormData({...formData, horaInicial: e.target.value})} />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">03. Hora Final</label>
                <input type="time" required className="w-full p-2 border rounded font-bold text-indigo-900" value={formData.horaFinal} onChange={e=>setFormData({...formData, horaFinal: e.target.value})} />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">04. Turno</label>
                <select className="w-full p-2 border rounded font-bold" value={formData.turno} onChange={e=>setFormData({...formData, turno: e.target.value})}>
                  <option value="">Selecione</option>{TURNOS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Supervisor</label>
                <input type="text" placeholder="Ex: CAP SILVA..." className="w-full p-2 border rounded font-bold text-indigo-900 uppercase" value={formData.supervisor} onChange={e=>setFormData({...formData, supervisor: e.target.value.toUpperCase()})} />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">MIKE DA OCORRÊNCIA</label>
                <input type="text" placeholder="Ex: M202612345" className="w-full p-2 border rounded font-bold text-indigo-900 uppercase" value={formData.mikeOcorrencia} onChange={e=>setFormData({...formData, mikeOcorrencia: e.target.value.toUpperCase()})} />
              </div>
            </div>

            <div className={`rounded-lg border p-3 ${occurrenceDuration.valid ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'}`}>
              <p className="text-[11px] font-bold uppercase text-gray-600 dark:text-gray-400">Duração calculada da ocorrência</p>
              <p className={`text-base font-black mt-1 ${occurrenceDuration.valid ? 'text-emerald-700' : 'text-amber-700'}`}>{occurrenceDuration.valid ? occurrenceDuration.label : 'Informe horários válidos'}</p>
              <p className="text-[11px] text-gray-600 dark:text-gray-400 mt-1">{occurrenceDuration.valid ? `Encerramento calculado: ${occurrenceDuration.endDateLabel}` : 'Se a hora final for menor que a inicial, o sistema considera encerramento no dia seguinte.'}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">05. Local (Endereço Completo)</label>
                <input type="text" required placeholder="Rua, Número, Bairro..." className="w-full p-2 border rounded uppercase" value={formData.local} onChange={e=>setFormData({...formData, local: e.target.value.toUpperCase()})} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">06. Coordenadas</label>
                  <input type="text" placeholder="-3.6881, -40.3496" className="w-full p-2 border rounded" value={formData.coordenadas} onChange={e=>setFormData({...formData, coordenadas: e.target.value})} />
                  <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-1 font-semibold">Ao informar latitude e longitude, a ocorrência será plotada automaticamente no mapa da Gestão de Produtividade.</p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">07. Município</label>
                  <select className="w-full p-2 border rounded uppercase" value={formData.municipio} onChange={e=>setFormData({...formData, municipio: e.target.value})}>
                    <option value="">Selecione</option>{CIDADES_SERVICO.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
            </div>

            {formData.municipio === 'OUTRA' && (
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Qual Município?</label>
                <input type="text" required className="w-full p-2 border rounded uppercase border-indigo-300" value={formData.municipioOutro} onChange={e=>setFormData({...formData, municipioOutro: e.target.value.toUpperCase()})} />
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-indigo-50 p-4 rounded-lg border border-indigo-100">
              <div>
                <label className="block text-xs font-bold text-indigo-800 uppercase mb-1">08. Tipo Policiamento</label>
                <select className="w-full p-2 border border-indigo-200 rounded bg-white dark:bg-gray-800" value={formData.tipoPoliciamento} onChange={e=>setFormData({...formData, tipoPoliciamento: e.target.value, vtrId: '', prefixo: ''})}>
                  <option value="">Selecione</option>{MODALIDADES.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-indigo-800 uppercase mb-3">09. {formData.tipoPoliciamento === 'MOTOPATRULHAMENTO' ? 'Moto Principal' : 'VTR Principal'}</label>
                <FleetCardSelector
                  vehicles={occurrenceFleetOptions}
                  value={formData.vtrId}
                  onChange={(vehicleId) => {
                    const v = (viaturas || []).find(item => item.id === vehicleId);
                    if (v) setFormData(prev => ({ ...prev, vtrId: v.id, prefixo: v.prefixo }));
                    else setFormData(prev => ({ ...prev, vtrId: '', prefixo: '' }));
                  }}
                  label={formData.tipoPoliciamento === 'MOTOPATRULHAMENTO' ? 'Selecione a moto da ocorrência' : 'Selecione a viatura da ocorrência'}
                  typeFilter={occurrenceFleetType}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-indigo-800 uppercase mb-1">10. HT(s)</label>
                <input type="text" inputMode="numeric" pattern="[0-9]*" placeholder="Somente números..." className="w-full p-2 border border-indigo-200 rounded bg-white dark:bg-gray-800" value={formData.ht} onChange={e=>setFormData({...formData, ht: sanitizeNumericInput(e.target.value)})} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-indigo-50 p-4 rounded-lg border border-indigo-100">
              <div>
                <label className="block text-xs font-bold text-indigo-800 uppercase mb-1">OPM da Ocorrência</label>
                <select className="w-full p-2 border border-indigo-200 rounded bg-white dark:bg-gray-800" value={formData.opm} onChange={e=>setFormData({...formData, opm: e.target.value, areaSelecionada: '', bairrosSelecionados: [], areaDigitada: ''})}>
                  <option value="">Selecione</option>{OPMS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
                {formData.opm === 'OUTRA' && (
                  <input type="text" placeholder="Qual OPM?" className="w-full p-2 border border-indigo-200 rounded bg-white dark:bg-gray-800 uppercase mt-2" value={formData.opmOutra} onChange={e=>setFormData({...formData, opmOutra: e.target.value.toUpperCase()})} />
                )}
              </div>
              <div>
                <label className="block text-xs font-bold text-indigo-800 uppercase mb-1 flex items-center"><MapPin size={14} className="mr-1"/> Área de Atuação</label>
                {AREAS_POR_OPM[formData.opm] ? (
                  <div className="space-y-3">
                    <select
                      className="w-full p-2 border border-indigo-200 rounded bg-white dark:bg-gray-800 uppercase"
                      value={formData.areaSelecionada}
                      onChange={e => setFormData({...formData, areaSelecionada: e.target.value, bairrosSelecionados: [], areaDigitada: ''})}
                    >
                      <option value="">Selecione</option>
                      {getAreaOptionsByOpm(formData.opm).map(area => <option key={area.label} value={area.label}>{area.label}</option>)}
                    </select>

                    {formData.areaSelecionada && formData.areaSelecionada !== 'OUTRA' && selectedAreaObj && selectedAreaObj.bairros.length > 0 && (
                      <div className="border border-indigo-200 rounded-lg bg-white dark:bg-gray-800 p-3">
                        <div className="flex items-center justify-between mb-2 gap-2">
                          <span className="text-[11px] font-bold text-indigo-700 uppercase">Bairros da {formData.areaSelecionada}</span>
                          <div className="flex gap-2">
                            <button type="button" onClick={() => setFormData(prev => ({ ...prev, bairrosSelecionados: getAreaOptionByLabel(prev.opm, prev.areaSelecionada)?.bairros || [] }))} className="text-[10px] font-bold text-blue-700 hover:underline">Marcar todos</button>
                            <button type="button" onClick={() => setFormData(prev => ({ ...prev, bairrosSelecionados: [] }))} className="text-[10px] font-bold text-red-600 hover:underline">Limpar</button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {(selectedAreaObj?.bairros || []).map(bairro => (
                            <label key={bairro} className="flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300 bg-indigo-50 border border-indigo-100 rounded px-2 py-2">
                              <input type="checkbox" checked={formData.bairrosSelecionados.includes(bairro)} onChange={() => toggleBairroSelecionado(bairro)} className="accent-indigo-700" />
                              <span>{bairro}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}

                    {formData.areaSelecionada && formData.areaSelecionada !== 'OUTRA' && selectedAreaObj && selectedAreaObj.bairros.length === 0 && (
                      <div className="border border-indigo-200 rounded-lg bg-indigo-50 p-3 text-xs font-semibold text-indigo-800">
                        Área selecionada sem subdivisão de bairros. Basta manter esta opção selecionada.
                      </div>
                    )}

                  </div>
                ) : (
                  <input type="text" placeholder="Relacione os bairros ou área..." className="w-full p-2 border border-indigo-200 rounded bg-white dark:bg-gray-800 uppercase" value={formData.areaDigitada} onChange={e=>setFormData({...formData, areaDigitada: e.target.value.toUpperCase()})} disabled={formData.opm !== 'OUTRA'} />
                )}
                {formData.opm !== 'OUTRA' && !AREAS_POR_OPM[formData.opm] && (
                  <p className="mt-2 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-2">A digitação manual da área só é liberada quando a OPM selecionada for OUTRA.</p>
                )}
              </div>
            </div>

            <div>
               <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 border-b pb-1">Composição da Equipe (11 a 14)</label>
               {formData.equipe.map((membro, index) => (
                  <div key={membro.id} className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3 items-end">
                    <div className="md:col-span-1">
                      <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">{membro.funcao}</label>
                      <input type="text" placeholder="Matrícula" className="w-full p-2 border rounded font-mono uppercase" value={membro.matricula} onChange={e => handleMatriculaChange(membro.id, e.target.value)} />
                    </div>
                    <div className="md:col-span-2 flex items-center space-x-2">
                      <input type="text" readOnly className="w-full p-2 border rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 uppercase text-sm" value={membro.nome ? `${membro.posto} ${membro.nome}` : ''} placeholder="Nome Auto-preenchido..." />
                      {index > 3 && (
                        <button onClick={() => removePatrulheiro(membro.id)} className="text-red-500 p-2 hover:bg-red-50 rounded"><Trash2 size={18}/></button>
                      )}
                    </div>
                  </div>
               ))}
               <button onClick={addPatrulheiro} className="text-indigo-600 font-bold text-xs flex items-center hover:underline mt-2"><Plus size={14} className="mr-1"/> Adicionar mais Patrulheiros</button>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">15. Composições no Apoio</label>
              <input type="text" placeholder="Ex: CP-3045, RAIO 01..." className="w-full p-2 border rounded uppercase" value={formData.apoio} onChange={e=>setFormData({...formData, apoio: e.target.value.toUpperCase()})} />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">16. Natureza da Ocorrência (Principal) <span className="text-red-600">*</span></label>
              <select
                required
                className={`w-full p-3 border-2 rounded uppercase font-bold focus:ring-indigo-500 ${!formData.natureza ? 'border-red-300 bg-red-50 text-red-700' : formData.natureza.includes('(CVLI)') ? 'border-red-400 bg-red-50 text-red-900' : formData.natureza.includes('(CVP)') ? 'border-amber-400 bg-amber-50 text-amber-900' : 'border-indigo-300 bg-indigo-50 text-indigo-900'}`}
                value={formData.natureza}
                onChange={e=>setFormData({...formData, natureza: e.target.value.toUpperCase()})}
              >
                <option value="">Selecione</option>
                {NATUREZAS_OCORRENCIA.map(n => <option key={n} value={n}>{n}</option>)}
              </select>
              <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-bold uppercase">
                <span className="px-2 py-1 rounded-full bg-red-100 text-red-700 border border-red-200">CVLI / maior gravidade</span>
                <span className="px-2 py-1 rounded-full bg-amber-100 text-amber-700 border border-amber-200">CVP / patrimoniais</span>
                <span className="px-2 py-1 rounded-full bg-indigo-100 text-indigo-700 border border-indigo-200">Demais naturezas</span>
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button onClick={validateStep1AndGo} className="bg-indigo-900 text-white px-6 py-2 rounded font-bold hover:bg-indigo-800 shadow flex items-center">Avançar <ArrowUp size={18} className="ml-1 rotate-90"/></button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 animate-fadeIn">

            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">17. Narrativa da Ocorrência</label>
              <textarea required rows="6" placeholder="Relate os fatos de forma clara e objetiva..." className="w-full p-3 border rounded uppercase bg-gray-50 dark:bg-gray-700 focus:bg-white dark:bg-gray-800 focus:ring-2 focus:ring-indigo-500" value={formData.narrativa} onChange={e=>setFormData({...formData, narrativa: e.target.value.toUpperCase()})}></textarea>
            </div>

            <div className="bg-orange-50 p-4 rounded-lg border border-orange-200 space-y-4">
              <h3 className="font-bold text-orange-900 border-b border-orange-200 pb-1 flex items-center"><Crosshair size={18} className="mr-2"/> Apreensões e Materiais</h3>

              <div>
                <label className="block text-xs font-bold text-orange-800 uppercase mb-1">18. Material Apresentado (Geral)</label>
                <input type="text" className="w-full p-2 border rounded uppercase" value={formData.materialApresentado} onChange={e=>setFormData({...formData, materialApresentado: e.target.value.toUpperCase()})} />
              </div>
              <div>
                <label className="block text-xs font-bold text-orange-800 uppercase mb-1">19. Veículo(s) [Marca/Modelo/Cor/Placa]</label>
                <input type="text" className="w-full p-2 border rounded uppercase" value={formData.veiculos} onChange={e=>setFormData({...formData, veiculos: e.target.value.toUpperCase()})} />
              </div>
              <div>
                <label className="block text-xs font-bold text-orange-800 uppercase mb-1">20. Arma(s) [Tipo/Marca/Calibre/Numeração/Munições]</label>
                <input type="text" placeholder="Ex: 01 REVÓLVER TAURUS CAL 38..." className="w-full p-2 border rounded uppercase" value={formData.armas} onChange={e=>setFormData({...formData, armas: e.target.value.toUpperCase()})} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-orange-800 uppercase mb-1">21. Entorpecente(s) [Tipo/Qtd(g)]</label>
                  <input type="text" placeholder="Ex: MACONHA 50g, COCAÍNA 10g..." className="w-full p-2 border rounded uppercase" value={formData.entorpecentes} onChange={e=>setFormData({...formData, entorpecentes: e.target.value.toUpperCase()})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-orange-800 uppercase mb-1">22. Valores Apreendidos (R$)</label>
                  <input type="text" placeholder="R$ 1.500,00" className="w-full p-2 border rounded uppercase font-bold text-green-700" value={formData.valores} onChange={e=>setFormData({...formData, valores: e.target.value.toUpperCase()})} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">23. Envolvido(s) / Vítimas</label>
                <textarea rows="3" placeholder="Nome, Idade, CPF..." className="w-full p-2 border rounded uppercase" value={formData.envolvidos} onChange={e=>setFormData({...formData, envolvidos: e.target.value.toUpperCase()})}></textarea>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">24. Suspeito(s) / Conduzidos</label>
                <textarea rows="3" placeholder="Nome, Idade, CPF, Alcunha..." className="w-full p-2 border rounded uppercase" value={formData.suspeitos} onChange={e=>setFormData({...formData, suspeitos: e.target.value.toUpperCase()})}></textarea>
              </div>
            </div>

            <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-200 space-y-4">
              <h3 className="font-bold text-indigo-900 border-b border-indigo-200 pb-1 flex items-center"><Gavel size={18} className="mr-2"/> Desfecho e Procedimentos</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-indigo-800 uppercase mb-1">25. Tipo do Procedimento</label>
                  <select className="w-full p-2 border border-indigo-200 rounded uppercase font-bold bg-white dark:bg-gray-800 focus:ring-indigo-500" value={formData.procedimento} onChange={e=>setFormData({...formData, procedimento: e.target.value})}>
                    <option value="">Selecione</option>{PROCEDIMENTOS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                  {formData.procedimento === 'OUTROS' && (
                    <input type="text" placeholder="Qual?" className="w-full p-2 border border-indigo-200 rounded mt-2 uppercase bg-white dark:bg-gray-800" value={formData.procedimentoOutro} onChange={e=>setFormData({...formData, procedimentoOutro: e.target.value.toUpperCase()})} />
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-800 uppercase mb-1">Anexar Documento do Procedimento</label>
                  {formData.anexoProcedimento ? (
                    <div className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 border border-indigo-200 rounded text-sm">
                      <span className="truncate text-indigo-700 mr-2 font-semibold flex items-center">
                        <CheckCircle size={14} className="mr-1"/> {formData.anexoProcedimento.name}
                      </span>
                      <button onClick={() => removeGenericFile('anexoProcedimento')} className="text-red-500 hover:text-red-700 flex-shrink-0"><XCircle size={16}/></button>
                    </div>
                  ) : (
                    <label className="flex items-center justify-center w-full p-2 border border-dashed border-indigo-400 bg-white dark:bg-gray-800 text-indigo-600 rounded cursor-pointer hover:bg-indigo-100 transition font-bold text-xs">
                      <Paperclip size={16} className="mr-1"/> Anexar Arquivo (PDF ou Imagem)
                      <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => handleGenericFileUpload(e, 'anexoProcedimento')} />
                    </label>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-indigo-800 uppercase mb-1">26. Capitulação Legal (Artigos)</label>
                <input type="text" placeholder="Ex: Art. 33 da Lei 11.343/06 (Tráfico)" className="w-full p-2 border border-indigo-200 rounded uppercase bg-white dark:bg-gray-800" value={formData.capitulacao} onChange={e=>setFormData({...formData, capitulacao: e.target.value.toUpperCase()})} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-indigo-800 uppercase mb-1">27. Situação do Conduzido</label>
                  <select className="w-full p-2 border border-indigo-200 rounded uppercase bg-white dark:bg-gray-800" value={formData.situacaoConduzido} onChange={e=>setFormData({...formData, situacaoConduzido: e.target.value})}>
                    <option>LIBERADO</option><option>PRESO / APREENDIDO</option><option>NÃO HOUVE CONDUZIDO</option><option>OUTRO</option>
                  </select>
                  {formData.situacaoConduzido === 'OUTRO' && (
                    <input type="text" placeholder="Descreva a Situação..." className="w-full p-2 border border-indigo-200 rounded mt-2 uppercase bg-white dark:bg-gray-800" value={formData.situacaoConduzidoOutro} onChange={e=>setFormData({...formData, situacaoConduzidoOutro: e.target.value.toUpperCase()})} />
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-800 uppercase mb-1">28. Delegado(a)</label>
                  <input type="text" className="w-full p-2 border border-indigo-200 rounded uppercase bg-white dark:bg-gray-800" value={formData.delegado} onChange={e=>setFormData({...formData, delegado: e.target.value.toUpperCase()})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-800 uppercase mb-1">29. Escrivão(ã)</label>
                  <input type="text" className="w-full p-2 border border-indigo-200 rounded uppercase bg-white dark:bg-gray-800" value={formData.escrivao} onChange={e=>setFormData({...formData, escrivao: e.target.value.toUpperCase()})} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-indigo-800 uppercase mb-1">30. Comentários Adicionais</label>
                <input type="text" className="w-full p-2 border border-indigo-200 rounded uppercase bg-white dark:bg-gray-800" value={formData.comentarios} onChange={e=>setFormData({...formData, comentarios: e.target.value.toUpperCase()})} />
              </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg border border-gray-200 dark:border-gray-700 mt-4">
              <h3 className="font-bold text-gray-800 dark:text-gray-100 border-b pb-1 mb-3 flex items-center"><Paperclip size={18} className="mr-2"/> Anexos Gerais da Ocorrência</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">Adicione fotos do material apreendido, local do crime, ou outros documentos relevantes.</p>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {formData.anexosGerais.map((anexo, index) => (
                  <div key={index} className="relative h-24 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 flex flex-col items-center justify-center overflow-hidden shadow-sm">
                    {anexo.type.includes('image') ? (
                      <img src={anexo.url} alt="Anexo" className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center justify-center p-2 text-indigo-700">
                        <FileText size={24} className="mb-1"/>
                        <span className="text-[9px] text-center font-bold break-words line-clamp-2 w-full">{anexo.name}</span>
                      </div>
                    )}
                    <button onClick={() => removeGenericFile('anexosGerais', index)} className="absolute top-1 right-1 bg-red-500 text-white rounded p-1 hover:bg-red-600 shadow"><Trash2 size={12}/></button>
                  </div>
                ))}

                <label className="flex flex-col items-center justify-center h-24 rounded border-2 border-dashed border-gray-400 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 cursor-pointer hover:bg-gray-100 dark:bg-gray-700 hover:text-indigo-600 transition">
                  <Plus size={24} className="mb-1"/>
                  <span className="text-[10px] font-bold">Novo Anexo</span>
                  <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => handleGenericFileUpload(e, 'anexosGerais', true)} />
                </label>
              </div>
            </div>

            <div className="flex justify-between mt-6 pt-4 border-t border-gray-300 dark:border-gray-600">
              <button onClick={() => setStep(1)} className="text-gray-600 dark:text-gray-400 px-6 py-2 rounded font-bold border hover:bg-gray-50 dark:bg-gray-700">⬅ Voltar</button>
              <button onClick={submitForm} className="bg-indigo-900 text-white px-6 py-3 rounded-lg font-bold hover:bg-indigo-800 shadow-lg text-lg flex items-center">
                <CheckCircle className="mr-2"/> SALVAR OCORRÊNCIA
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
