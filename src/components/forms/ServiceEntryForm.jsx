import React, { useState, useEffect, useMemo } from 'react';
import { Shield, Car, Users, Wrench, CheckCircle, Camera, Plus, Search, UserPlus, Trash2, ArrowUp, Clock, MapPin } from 'lucide-react';
import { MODALIDADES, OPMS } from '../../constants/fleet';
import { TURNOS, TURNO_DURATION_RULES } from '../../constants/serviceConstants';
import { TIPOS_SERVICO } from '../../constants/ocorrencias';
import { CHECKLIST_CATEGORIES_VTR, CHECKLIST_CATEGORIES_MOTO } from '../../constants/checklist';
import { DECLARACAO_SEM_ALTERACAO } from '../../constants/appConstants';
import { AREAS_POR_OPM } from '../../constants/areas';
import { getNowFortaleza, getSystemTimestampISO, parseDateAndTimeLocal } from '../../utils/dateUtils';
import { formatMatricula, matriculasMatch } from '../../utils/stringUtils';
import { formatCurrencyBRLInput } from '../../utils/serviceUtils';
import { sanitizeNumericInput } from '../../rules/materialRules';
import { isServiceActive, calculateServiceSchedule, getServiceDefaultTeam, checkVehicleConflict, validateDuplicateMatriculas, checkPrefixoPlacaEmFrota } from '../../rules/serviceRules';
import { getAreaOptionsByOpm, getAreaOptionByLabel, buildAreaAtuacao } from '../../rules/areaRules';
import { buildFleetSelectionEntries, getVehicleTypeLabel } from '../../rules/fleetRules';
import FleetCardSelector from '../shared/FleetCardSelector';

export default function ServiceEntryForm({ viaturas, onSave, userData, servicos, usersDb, efetivoPlanilha, setView, showToast }) {
  const [step, setStep] = useState(1);
  const [permitirNovo, setPermitirNovo] = useState(false);
  const [conflitoEquipe, setConflitoEquipe] = useState(null);
  const [remanejamentosDetalhados, setRemanejamentosDetalhados] = useState([]);
  const [erroReforco, setErroReforco] = useState(null);

  const [formData, setFormData] = useState({
    modalidade: '',
    opm: '',
    opmOutra: '',
    ht: '',
    areaAtuacao: '',
    areaSelecionada: '',
    bairrosSelecionados: [],
    areaDigitada: '',
    turno: '',
    tipoServico: '',
    horaInicial: '',
    horaFinal: '',
    equipe: getServiceDefaultTeam('', userData),
    vtrId: '', prefixo: '', placa: '', prefixoManualReforco: '', placaManualReforco: '',
    motosEquipe: {},
    SaldoDoCartão: '', kmAtual: '', kmProximatrocaOleo: '',
    itens: {},
    outrasAlteracoes: '',
    fotos: {}
  });

  const checklistJaFeitoHoje = (servicos || []).find(c => {
    return c.matricula === userData?.matricula && isServiceActive(c);
  });

  const serviceSchedule = useMemo(() => calculateServiceSchedule({
    turno: formData.turno,
    horaInicial: formData.horaInicial,
    horaFinal: formData.horaFinal
  }), [formData.turno, formData.horaInicial, formData.horaFinal]);

  const turnoHorasPermitidasLabel = useMemo(() => {
    const durations = TURNO_DURATION_RULES[formData.turno] || [];
    return durations.length > 0 ? durations.join(', ') : '';
  }, [formData.turno]);

  const horaInicialNoFuturo = useMemo(() => {
    if (!formData.horaInicial) return false;
    const now = getNowFortaleza();
    const start = parseDateAndTimeLocal(new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0], formData.horaInicial);
    return !!start && start.getTime() > now.getTime();
  }, [formData.horaInicial]);

  useEffect(() => {
    const initItens = {};
    const categorias = formData.modalidade === 'MOTOPATRULHAMENTO' ? CHECKLIST_CATEGORIES_MOTO : CHECKLIST_CATEGORIES_VTR;
    const isPeOuFixo = formData.modalidade === 'POSTO FIXO' || formData.modalidade === 'A PÉ';
    const isReforcoExterno = formData.modalidade === 'VIATURA(REFORÇO)';

    if (!isPeOuFixo && !isReforcoExterno) {
      Object.values(categorias).flat().forEach(item => { initItens[item] = { status: 'OK', obs: '' }; });
    }

    // Limpar erros de VIATURA(REFORÇO) quando modalidade muda
    if (!isReforcoExterno) {
      setErroReforco(null);
    }

    setFormData(prev => {
      const equipeBase = getServiceDefaultTeam(prev.modalidade, userData);
      const equipeAtual = Array.isArray(prev.equipe) ? prev.equipe : [];
      const comandanteAtual = equipeAtual[0] || equipeBase[0];
      const demaisValidos = isPeOuFixo
        ? equipeAtual.filter((m, idx) => idx > 0 && m.funcao !== 'MOTORISTA')
        : equipeAtual.filter((m, idx) => idx > 0);
      return {
        ...prev,
        itens: initItens,
        fotos: {},
        motosEquipe: isReforcoExterno ? prev.motosEquipe : {},
        equipe: [
          { ...equipeBase[0], ...comandanteAtual, funcao: 'CMDE DA EQUIPE' },
          ...(isPeOuFixo ? demaisValidos : [{ ...(equipeAtual.find(m => m.funcao === 'MOTORISTA') || equipeBase[1]) }, ...demaisValidos.filter(m => m.funcao !== 'MOTORISTA')])
        ]
      };
    });
  }, [formData.modalidade, userData]);

  const handleMatriculaChange = (id, val) => {
    let cleanVal = formatMatricula(val);

    setFormData(prev => {
      const newEquipe = prev.equipe.map(m => {
        if (m.id === id) {
          let novoNome = '';
          let novoNomeComp = '';
          let novoPosto = '';
          let novoTelefone = m.telefone;

          if (cleanVal) {
            const userDB = usersDb.find(u => matriculasMatch(u.matricula, cleanVal));
            if (userDB) {
              novoNome = userDB.name;
              novoNomeComp = userDB.nomeCompleto;
              novoPosto = userDB.posto;
              novoTelefone = userDB.telefone || novoTelefone;
            } else {
              const userSheet = (efetivoPlanilha || []).find(r => r[0] && matriculasMatch(String(r[0]).trim().toUpperCase(), cleanVal));
              if (userSheet) {
                novoPosto = userSheet[1] || '';
                novoNomeComp = userSheet[2] || '';
                novoNome = userSheet[3] || userSheet[2] || '';
              }
            }
          }

          return { ...m, matricula: cleanVal, nome: novoNome, nomeCompleto: novoNomeComp, posto: novoPosto, telefone: novoTelefone };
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
      equipe: [...prev.equipe, { id: Date.now(), funcao: `PATRULHEIRO 0${num}`, matricula: '', nome: '', nomeCompleto: '', posto: '', telefone: '' }]
    }));
  };

  const removePatrulheiro = (id) => {
    setFormData(prev => {
      const newMotosEquipe = { ...prev.motosEquipe };
      delete newMotosEquipe[id];
      return {
        ...prev,
        equipe: prev.equipe.filter(m => m.id !== id),
        motosEquipe: newMotosEquipe
      };
    });
  };

  const handleVtrSelect = (e) => {
    const v = (viaturas || []).find(v => v.id === e.target.value);
    if (v) setFormData({ ...formData, vtrId: v.id, prefixo: v.prefixo, placa: v.placa });
  };

  const handleItemChange = (item, field, value) => {
    setFormData(prev => {
      const nextItem = { ...prev.itens[item], [field]: value };
      if (field === 'status' && value === 'OK') {
        nextItem.obs = '';
      }

      const nextFotos = { ...prev.fotos };
      if (field === 'status' && value !== 'Alterado') {
        delete nextFotos[item];
      }

      return {
        ...prev,
        itens: { ...prev.itens, [item]: nextItem },
        fotos: nextFotos
      };
    });
  };

  const handlePhotoUpload = (e, angle) => {
    try {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_DIMENSION = 600;
          let width = img.width; let height = img.height;
          if (width > height) { if (width > MAX_DIMENSION) { height *= MAX_DIMENSION / width; width = MAX_DIMENSION; } }
          else { if (height > MAX_DIMENSION) { width *= MAX_DIMENSION / height; height = MAX_DIMENSION; } }

          canvas.width = width; canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.4);
          const metadata = { name: file.name, sizeKb: `${((compressedDataUrl.length * 0.75) / 1024).toFixed(2)}`, lastMod: getSystemTimestampISO() };

          setFormData(prev => ({ ...prev, fotos: { ...prev.fotos, [angle]: { url: compressedDataUrl, metadata } } }));
        };
        img.onerror = () => showToast("Erro ao processar a imagem. Tente outra.", "error");
        img.src = event.target.result;
      };
      reader.onerror = () => showToast("Erro ao ler o arquivo.", "error");
      reader.readAsDataURL(file);
    } catch (err) {
      showToast("Erro no upload da imagem: " + err.message, "error");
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

  const validateStep1AndGo = () => {
    const finalArea = buildAreaAtuacao(formData.opm, formData.areaSelecionada, formData.bairrosSelecionados, formData.areaDigitada);

    if (!formData.modalidade || !formData.opm || !formData.turno || !formData.tipoServico) return alert("Selecione modalidade, OPM, turno e tipo de serviço.");
    if (!formData.horaInicial || !formData.horaFinal) return alert("Preencha as horas iniciais e finais do turno.");
    if (horaInicialNoFuturo) return alert("A hora inicial não pode estar no futuro. Informe um horário já iniciado.");
    if (!serviceSchedule.valid) return alert(serviceSchedule.message);
    if (formData.opm === 'OUTRA' && !formData.opmOutra) return alert("Preencha a OPM Outra.");
    const areaSelecionadaObj = getAreaOptionByLabel(formData.opm, formData.areaSelecionada);
    if (areaSelecionadaObj && areaSelecionadaObj.bairros.length > 0 && formData.bairrosSelecionados.length === 0) {
      return alert("Selecione pelo menos um bairro da área de atuação.");
    }
    if (!finalArea) return alert("Preencha a Área de Atuação.");

    setFormData({
      ...formData,
      areaAtuacao: finalArea.toUpperCase(),
      dataPrevistaTermino: serviceSchedule.end?.toISOString() || '',
      duracaoTurnoHoras: serviceSchedule.durationHours || ''
    });
    setStep(2);
  };

  const validateStep2AndGo = () => {
    const memSemMatricula = formData.equipe.filter(m => !m.matricula);
    if (memSemMatricula.length > 0) return alert("Todas as funções na equipe devem ter uma matrícula preenchida.");

    const memInvalidos = formData.equipe.filter(m => !m.nome && m.matricula !== 'DEV');
    if (memInvalidos.length > 0) {
        return alert(`Matrícula(s) não encontrada(s) na base de dados: ${memInvalidos.map(m => m.matricula).join(', ')}. Insira matrículas válidas.`);
    }

    // ATUALIZAÇÃO 5: Validar matrículas duplicadas na equipe
    const duplicataCheck = validateDuplicateMatriculas(formData.equipe);
    if (!duplicataCheck.valid) {
      return alert(`Erro: ${duplicataCheck.message}`);
    }

    const servicosAtivos = (servicos || []).filter(isServiceActive);
    let conflito = null;

    formData.equipe.forEach(m => {
       const servicoConflitante = servicosAtivos.find(serv => serv.equipe?.some(eq => eq.matricula === m.matricula));
       if (servicoConflitante && !permitirNovo) {
         conflito = { pm: m, servicoAnterior: servicoConflitante };
       }
    });

    if (conflito) {
      setConflitoEquipe(conflito);
      return;
    }

    // ATUALIZAÇÃO 1: Validar bloqueio de duas equipes na mesma viatura
    const vehicleConflict = checkVehicleConflict(formData, servicos || []);
    if (vehicleConflict?.conflito) {
      let mensagem = '';
      if (vehicleConflict.tipo === 'viatura') {
        mensagem = `Bloqueado: A viatura ${vehicleConflict.servicoAnterior.prefixo || vehicleConflict.servicoAnterior.modalidade} já está em serviço ativo. Duas equipes não podem usar a mesma viatura simultaneamente.`;
      } else if (vehicleConflict.tipo === 'motopatrulhamento') {
        const motosEmUsoDescricao = vehicleConflict.motosEmUso.map(m => `Moto ${m.prefixo} (${m.servicoAnterior.prefixo || m.servicoAnterior.modalidade})`).join(', ');
        mensagem = `Bloqueado: ${motosEmUsoDescricao} já estão em serviço ativo. Duas equipes não podem usar a mesma moto simultaneamente.`;
      } else if (vehicleConflict.tipo === 'reforco') {
        mensagem = `Bloqueado: A viatura de reforço ${vehicleConflict.prefixo} já está em uso. Duas equipes não podem usar o mesmo prefixo simultaneamente.`;
      }
      return alert(mensagem);
    }

    if (formData.modalidade === 'POSTO FIXO' || formData.modalidade === 'A PÉ') setStep(4);
    else setStep(3);
  };

  const getRequiredPhotos = () => {
    return Object.entries(formData.itens || {})
      .filter(([, info]) => info?.status === 'Alterado')
      .map(([item]) => item);
  };

  const submitForm = () => {
    const requiredPhotos = getRequiredPhotos();
    const uploadedAngles = Object.keys(formData.fotos || {});

    // ATUALIZAÇÃO 4: Validação para VIATURA(REFORÇO) - com validação robusta de prefixo/placa
    if (formData.modalidade === 'VIATURA(REFORÇO)') {
      const prefixoReforco = (formData.prefixoManualReforco || '').trim();
      const placaReforco = (formData.placaManualReforco || '').trim();

      if (!prefixoReforco) {
        return alert("Preencha o prefixo da viatura de reforço. Este é um campo obrigatório.");
      }

      if (prefixoReforco.length < 3) {
        return alert("O prefixo da viatura deve ter no mínimo 3 caracteres.");
      }

      // Validação final: Verificar se prefixo/placa já existem na frota
      const validacaoFinal = checkPrefixoPlacaEmFrota(prefixoReforco, placaReforco, viaturas);
      if (!validacaoFinal.valid) {
        return alert(validacaoFinal.message);
      }

      if (!formData.kmAtual || !formData.trocaOleo) {
        return alert("Preencha o KM Atual e informe a situação da troca de óleo.");
      }
    }
    // Validação para outras viaturas (VIATURA, MOTO, etc)
    else if (formData.modalidade.includes('VIATURA') && (!formData.vtrId || !formData.kmAtual || !formData.trocaOleo)) {
      return alert("Selecione a viatura, preencha o KM Atual e informe a troca de óleo.");
    }

    // ATUALIZAÇÃO 2: Validar KM individual para MOTOPATRULHAMENTO
    if (formData.modalidade === 'MOTOPATRULHAMENTO') {
      const semMoto = formData.equipe.filter(m => !formData.motosEquipe[m.id]?.vtrId);
      if (semMoto.length > 0) return alert(`Selecione uma moto para cada componente da equipa.`);

      // Verificar KM para cada moto individual
      const motosComKmFaltando = [];
      Object.entries(formData.motosEquipe || {}).forEach(([membroId, moto]) => {
        if (!moto?.kmAtual || moto.kmAtual === '') {
          const membro = formData.equipe.find(m => m.id == membroId);
          if (membro) {
            motosComKmFaltando.push(`${moto.prefixo} (${membro.funcao})`);
          }
        }
      });
      if (motosComKmFaltando.length > 0) {
        return alert(`Preencha o KM Atual para cada moto: ${motosComKmFaltando.join(', ')}`);
      }

      if (!formData.kmAtual || !formData.trocaOleo) return alert("Preencha o KM Atual geral e informe a troca de óleo.");
    }

    const opmFinal = formData.opm === 'OUTRA' ? formData.opmOutra : formData.opm;
    const municipioContabilizado = (
      formData.modalidade === 'SUPERVISÃO' ||
      opmFinal === '1ªCIA DO 3ºBPM' ||
      opmFinal === '4ªCIA DO 3ºBPM'
    ) ? 'SOBRAL' : '';

    // ATUALIZAÇÃO 3: Incluir remanejamentosDetalhados no payload
    onSave({
      ...formData,
      prefixo: formData.modalidade === 'VIATURA(REFORÇO)' ? (formData.prefixoManualReforco || '').toUpperCase() : formData.prefixo,
      placa: formData.modalidade === 'VIATURA(REFORÇO)' ? (formData.placaManualReforco || '').toUpperCase() : formData.placa,
      opm: opmFinal,
      municipio: municipioContabilizado,
      userId: userData?.matricula,
      matricula: userData?.matricula,
      posto: userData?.posto,
      userName: userData?.name,
      date: getSystemTimestampISO(),
      dataPrevistaTermino: serviceSchedule.end?.toISOString() || null,
      duracaoTurnoHoras: serviceSchedule.durationHours || null,
      trocaRegistrada: permitirNovo,
      conflitoAudit: permitirNovo && conflitoEquipe ? `Comandante transferiu PM ${conflitoEquipe.pm.posto} ${conflitoEquipe.pm.nome} (${conflitoEquipe.pm.matricula}) do serviço ativo ${conflitoEquipe.servicoAnterior.prefixo || conflitoEquipe.servicoAnterior.modalidade}` : null,
      remanejamentosDetalhados: remanejamentosDetalhados.length > 0 ? remanejamentosDetalhados : null
    });
  };

  if (checklistJaFeitoHoje && !permitirNovo) {
    return (
      <div className="max-w-2xl mx-auto mt-10 p-8 bg-white rounded-xl shadow-lg border-t-4 border-blue-500 text-center animate-fadeIn">
        <Car size={60} className="text-blue-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Serviço em Andamento</h2>
        <p className="text-gray-600 mb-4">
          Você já iniciou um serviço na equipe conectada à VTR/Modalidade <b className="text-lg text-[#004b23]">{checklistJaFeitoHoje.prefixo || checklistJaFeitoHoje.modalidade}</b> até às {checklistJaFeitoHoje.horaFinal}.
        </p>
        <div className="bg-blue-50 text-blue-800 p-4 rounded-lg text-sm mb-6 border border-blue-200">
          Deseja desconectar desta viatura para assumir uma nova?
          <br/><br/>
          <span className="text-xs text-red-600 font-bold">Atenção: Esta ação ficará registrada no sistema para fins de auditoria do Comando.</span>
        </div>
        <div className="flex justify-center space-x-4">
          <button onClick={() => setPermitirNovo(true)} className="bg-red-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-red-700 shadow transition">SIM, ASSUMIR NOVO SERVIÇO</button>
          <button onClick={() => setView('user_hist')} className="bg-gray-200 text-gray-800 px-6 py-2 rounded-lg font-bold hover:bg-gray-300 shadow transition">NÃO, VOLTAR</button>
        </div>
      </div>
    );
  }

  if (conflitoEquipe && !permitirNovo) {
    return (
      <div className="max-w-2xl mx-auto mt-10 p-8 bg-white rounded-xl shadow-lg border-t-4 border-orange-500 text-center animate-fadeIn">
        <Users size={60} className="text-orange-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Atenção: Transferência de Equipe!</h2>
        <p className="text-gray-600 mb-4">
          O PM <b>{conflitoEquipe.pm.posto} {conflitoEquipe.pm.nome || conflitoEquipe.pm.matricula}</b> já está relacionado noutra Entrada de Serviço ativa (<b className="text-[#004b23]">{conflitoEquipe.servicoAnterior.prefixo || conflitoEquipe.servicoAnterior.modalidade}</b>).
        </p>
        <div className="bg-orange-50 text-orange-800 p-4 rounded-lg text-sm mb-6 border border-orange-200 text-left">
          <strong>Regras do Comando:</strong> Confirma que este PM foi transferido para a sua equipe para este turno?
          <br/><br/>
          Se avançar, o PM passará a constar na sua equipe e esta alteração ficará registada no painel de Auditoria do Comando.
        </div>
        <div className="flex justify-center space-x-4">
          <button onClick={() => {
            // ATUALIZAÇÃO 3: Registrar o remanejamento quando confirmado
            if (conflitoEquipe?.pm) {
              const remanejamento = {
                matricula: conflitoEquipe.pm.matricula,
                nome: conflitoEquipe.pm.nome,
                posto: conflitoEquipe.pm.posto,
                funcaoAnterior: conflitoEquipe.servicoAnterior.prefixo || conflitoEquipe.servicoAnterior.modalidade,
                funcaoNova: conflitoEquipe.pm.funcao || 'SEM ESPECIFICAÇÃO',
                tipoMudanca: 'REMANEJAMENTO',
                dataHora: new Date().toISOString()
              };
              setRemanejamentosDetalhados(prev => [...prev, remanejamento]);
            }
            setPermitirNovo(true);
            setConflitoEquipe(null);
            if(formData.modalidade==='POSTO FIXO' || formData.modalidade==='A PÉ') setStep(4); else setStep(3);
          }} className="bg-orange-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-orange-700 shadow transition">SIM, CONFIRMAR TRANSFERÊNCIA</button>
          <button onClick={() => { setConflitoEquipe(null); setStep(2); }} className="bg-gray-200 text-gray-800 px-6 py-2 rounded-lg font-bold hover:bg-gray-300 shadow transition">NÃO, VOLTAR E CORRIGIR</button>
        </div>
      </div>
    );
  }

  const temAlteracao = formData.modalidade !== 'POSTO FIXO' && formData.modalidade !== 'A PÉ' && formData.modalidade !== 'VIATURA(REFORÇO)' && Object.values(formData.itens || {}).some(i => i?.status === 'Alterado');
  const motosLivres = (viaturas || []).filter(v => v.condicao !== 'Inoperante' && v.tipoVeiculo === 'MOTO');
  const carrosLivres = (viaturas || []).filter(v => v.condicao !== 'Inoperante' && v.tipoVeiculo !== 'MOTO');
  const frotaLivres = [...carrosLivres, ...motosLivres];
  const frotaSelectionEntries = buildFleetSelectionEntries(frotaLivres);
  const motoSelectionEntries = buildFleetSelectionEntries(motosLivres);
  const requiredPhotoItems = getRequiredPhotos();
  const selectedAreaObj = getAreaOptionByLabel(formData.opm, formData.areaSelecionada);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-[#004b23] text-white p-6 rounded-t-xl flex justify-between items-center shadow-lg">
        <div>
          <h2 className="text-2xl font-bold">Nova Entrada de Serviço</h2>
          <p className="text-green-200 text-sm">Preencha com rigor as configurações do seu turno e patrulha.</p>
        </div>
        <Shield size={40} className="text-[#ffb703] opacity-80" />
      </div>

      <div className="bg-white p-6 shadow-md rounded-b-xl border border-gray-200">

        <div className="flex border-b mb-6 pb-4 overflow-x-auto text-sm">
          {['1. Serviço', '2. Equipe', '3. Veículo', '4. Fotos/Conclusão'].map((s, i) => {
             if (s === '3. Veículo' && (formData.modalidade === 'POSTO FIXO' || formData.modalidade === 'A PÉ')) return null;
             const realIndex = i + 1;
             return (
              <button key={i} onClick={() => setStep(realIndex)} disabled={step < realIndex} className={`px-4 py-2 font-bold whitespace-nowrap ${step === realIndex ? 'text-[#004b23] border-b-4 border-[#ffb703]' : 'text-gray-400'}`}>
                {s}
              </button>
             );
          })}
        </div>

        {step === 1 && (
          <div className="space-y-5 animate-fadeIn">
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <h3 className="font-bold text-gray-700 mb-4 border-b pb-2">Configurações Gerais da Patrulha</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Modalidade</label>
                  <select className="w-full p-2 border border-gray-300 rounded bg-white font-bold text-[#004b23]" value={formData.modalidade} onChange={e=>setFormData({...formData, modalidade: e.target.value})}>
                    <option value="">Selecione</option>{MODALIDADES.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">OPM do Serviço</label>
                  <select className="w-full p-2 border border-gray-300 rounded bg-white" value={formData.opm} onChange={e=>setFormData({...formData, opm: e.target.value, areaSelecionada: '', bairrosSelecionados: [], areaDigitada: ''})}>
                    <option value="">Selecione</option>{OPMS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                {formData.opm === 'OUTRA' && (
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">OPM Outra</label>
                    <input type="text" className="w-full p-2 border border-gray-300 rounded bg-white uppercase" value={formData.opmOutra} onChange={e=>setFormData({...formData, opmOutra: e.target.value.toUpperCase()})} />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Nº do HT</label>
                  <input type="text" inputMode="numeric" pattern="[0-9]*" placeholder="Somente números..." className="w-full p-2 border border-gray-300 rounded bg-white" value={formData.ht} onChange={e=>setFormData({...formData, ht: sanitizeNumericInput(e.target.value)})} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1 flex items-center"><MapPin size={14} className="mr-1"/> Área de Atuação</label>
                  {AREAS_POR_OPM[formData.opm] ? (
                    <div className="space-y-3">
                      <select
                        className="w-full p-2 border border-gray-300 rounded bg-white uppercase"
                        value={formData.areaSelecionada}
                        onChange={e => setFormData({...formData, areaSelecionada: e.target.value, bairrosSelecionados: [], areaDigitada: ''})}
                      >
                        <option value="">Selecione</option>
                        {getAreaOptionsByOpm(formData.opm).map(area => <option key={area.label} value={area.label}>{area.label}</option>)}
                      </select>

                      {formData.areaSelecionada && formData.areaSelecionada !== 'OUTRA' && selectedAreaObj && selectedAreaObj.bairros.length > 0 && (
                        <div className="border border-gray-200 rounded-lg bg-gray-50 p-3">
                          <div className="flex items-center justify-between mb-2 gap-2">
                            <span className="text-[11px] font-bold text-gray-600 uppercase">Bairros da {formData.areaSelecionada}</span>
                            <div className="flex gap-2">
                              <button type="button" onClick={() => setFormData(prev => ({ ...prev, bairrosSelecionados: getAreaOptionByLabel(prev.opm, prev.areaSelecionada)?.bairros || [] }))} className="text-[10px] font-bold text-blue-700 hover:underline">Marcar todos</button>
                              <button type="button" onClick={() => setFormData(prev => ({ ...prev, bairrosSelecionados: [] }))} className="text-[10px] font-bold text-red-600 hover:underline">Limpar</button>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {(selectedAreaObj?.bairros || []).map(bairro => (
                              <label key={bairro} className="flex items-center gap-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded px-2 py-2">
                                <input type="checkbox" checked={formData.bairrosSelecionados.includes(bairro)} onChange={() => toggleBairroSelecionado(bairro)} className="accent-[#004b23]" />
                                <span>{bairro}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      )}

                      {formData.areaSelecionada && formData.areaSelecionada !== 'OUTRA' && selectedAreaObj && selectedAreaObj.bairros.length === 0 && (
                        <div className="border border-gray-200 rounded-lg bg-blue-50 p-3 text-xs font-semibold text-blue-800">
                          Área selecionada sem subdivisão de bairros. Basta manter esta opção selecionada.
                        </div>
                      )}

                    </div>
                  ) : (
                    <input type="text" placeholder="Relacione os bairros ou área de operação..." className="w-full p-2 border border-gray-300 rounded bg-white uppercase" value={formData.areaDigitada} onChange={e=>setFormData({...formData, areaDigitada: e.target.value.toUpperCase()})} disabled={formData.opm !== 'OUTRA'} />
                  )}
                  {formData.opm !== 'OUTRA' && !AREAS_POR_OPM[formData.opm] && (
                    <p className="mt-2 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-2">A digitação manual da área só é liberada quando a OPM selecionada for OUTRA.</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Turno & Tipo de Serviço</label>
                  <div className="flex space-x-2">
                    <select className="w-1/3 p-2 border border-gray-300 rounded bg-white" value={formData.turno} onChange={e=>setFormData({...formData, turno: e.target.value})}>
                      <option value="">Selecione</option>{TURNOS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <select className="w-2/3 p-2 border border-gray-300 rounded bg-white" value={formData.tipoServico} onChange={e=>setFormData({...formData, tipoServico: e.target.value})}>
                      <option value="">Selecione</option>{TIPOS_SERVICO.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 p-6 rounded-lg border-2 border-blue-500 mb-6 mt-4 relative">
              <div className="absolute -top-3 left-4 bg-blue-600 text-white px-3 py-1 rounded text-xs font-bold flex items-center shadow">
                <Clock size={14} className="mr-1"/> Duração do Turno
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-blue-900 uppercase mb-1">Hora Inicial</label>
                  <input type="time" required className="w-full p-3 border-2 border-blue-300 rounded bg-white focus:ring-2 focus:ring-blue-600 font-bold text-xl text-blue-900 text-center" value={formData.horaInicial} onChange={e=>setFormData({...formData, horaInicial: e.target.value})} />
                  {horaInicialNoFuturo && <p className="text-[11px] text-red-700 mt-2 font-bold text-center">Horário inicial no futuro não é permitido.</p>}
                </div>
                <div>
                  <label className="block text-sm font-bold text-blue-900 uppercase mb-1">Hora Final (Término)</label>
                  <input type="time" required className="w-full p-3 border-2 border-blue-300 rounded bg-white focus:ring-2 focus:ring-blue-600 font-bold text-xl text-blue-900 text-center" value={formData.horaFinal} onChange={e=>setFormData({...formData, horaFinal: e.target.value})} />
                  <p className="text-[10px] text-blue-700 mt-1 font-bold text-center">O sistema irá desconectar a equipe automaticamente após esta hora/data prevista.</p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="bg-white border border-blue-200 rounded-lg p-3">
                  <span className="block text-[11px] font-bold uppercase text-blue-700">Horas aceitas para o turno</span>
                  <strong className="text-blue-900 text-lg">{turnoHorasPermitidasLabel || 'Selecione o turno'}</strong>
                </div>
                <div className="bg-white border border-blue-200 rounded-lg p-3 md:col-span-2">
                  <span className="block text-[11px] font-bold uppercase text-blue-700">Data prevista de término</span>
                  <strong className={`text-lg ${serviceSchedule.valid ? 'text-blue-900' : 'text-red-700'}`}>{serviceSchedule.valid ? serviceSchedule.endDateLabel : 'Aguardando horário válido'}</strong>
                  <p className="text-[11px] mt-1 font-semibold text-gray-600">{serviceSchedule.valid ? `Duração total calculada: ${serviceSchedule.durationHours} hora(s).` : 'Informe um intervalo compatível com as regras do turno.'}</p>
                </div>
              </div>

              <div className="mt-3 text-[11px] rounded-lg border border-blue-200 bg-white p-3 text-blue-900 font-semibold">
                Regras: Turnos A e B aceitam apenas 6, 7, 8, 9, 10, 11, 12 ou 14 horas. Turno 24HRS aceita apenas 24 horas. Turno 48HRS aceita apenas 48 horas.
              </div>

              {!serviceSchedule.valid && formData.horaInicial && formData.horaFinal && (
                <div className="mt-3 text-[11px] rounded-lg border border-red-200 bg-red-50 p-3 text-red-700 font-bold">
                  {serviceSchedule.message}
                </div>
              )}
            </div>

            <div className="flex justify-end mt-6">
              <button onClick={validateStep1AndGo} className="bg-[#004b23] text-white px-6 py-2 rounded font-bold hover:bg-green-800 shadow flex items-center">Avançar para Equipe <ArrowUp size={18} className="ml-1 rotate-90"/></button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4 animate-fadeIn">
            <div className="bg-yellow-50 p-4 rounded text-sm text-yellow-800 border border-yellow-200 flex items-start">
              <Users size={20} className="mr-2 mt-0.5 flex-shrink-0"/>
              <p>Preencha as matrículas. O sistema completará o nome automaticamente. <br/><b>Nota:</b> O {formData.modalidade==='MOTOPATRULHAMENTO'?'Piloto 1 / ' : ''}CMDE deve ser o principal responsável.</p>
            </div>

            {formData.equipe.map((membro, index) => (
              <div key={membro.id} className="bg-gray-50 border p-4 rounded-lg relative">
                <h4 className="text-[#004b23] font-bold mb-3 border-b pb-1 text-sm">{membro.funcao}</h4>
                {index > 1 && (
                  <button onClick={() => removePatrulheiro(membro.id)} className="absolute top-4 right-4 text-red-500 hover:bg-red-100 p-1 rounded"><Trash2 size={16}/></button>
                )}

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="md:col-span-1">
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Matrícula</label>
                    <input type="text" required placeholder="000000" className="w-full p-2 border rounded font-mono uppercase bg-white focus:ring-2 focus:ring-[#004b23]" value={membro.matricula} onChange={e => handleMatriculaChange(membro.id, e.target.value)} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Policial (Auto-preenchimento)</label>
                    {membro.nome ? (
                      <input type="text" readOnly className="w-full p-2 border rounded bg-gray-200 text-[#004b23] font-bold uppercase" value={`${membro.posto} ${membro.nome}`} />
                    ) : (
                      <div className="w-full p-2 border-2 border-dashed border-orange-400 bg-orange-50 text-orange-700 rounded font-bold flex items-center text-sm" style={{ height: '42px' }}>
                         <Search size={16} className="mr-2 animate-pulse" /> Aguardando Matrícula...
                      </div>
                    )}
                  </div>
                  <div className="md:col-span-1">
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Telefone {index===0 ? '(Obrigatório)' : ''}</label>
                    <input type="tel" required={index===0} className="w-full p-2 border rounded uppercase bg-white focus:ring-2 focus:ring-[#004b23]" value={membro.telefone || ''} onChange={e => {
                       const val = e.target.value;
                       setFormData(prev => ({ ...prev, equipe: prev.equipe.map(x => x.id === membro.id ? {...x, telefone: val} : x) }))
                    }} />
                  </div>
                </div>
              </div>
            ))}

            <button onClick={addPatrulheiro} className="w-full py-3 border-2 border-dashed border-[#004b23] text-[#004b23] font-bold rounded-lg hover:bg-green-50 transition flex items-center justify-center">
               <UserPlus size={18} className="mr-2"/> Adicionar Componente (Patrulheiro)
            </button>

            <div className="flex justify-between mt-6">
              <button onClick={() => setStep(1)} className="text-gray-600 px-6 py-2 rounded font-bold border hover:bg-gray-50">⬅ Voltar</button>
              <button onClick={validateStep2AndGo} className="bg-[#004b23] text-white px-6 py-2 rounded font-bold hover:bg-green-800 shadow">Confirmar Equipe ➔</button>
            </div>
          </div>
        )}

        {step === 3 && formData.modalidade !== 'POSTO FIXO' && formData.modalidade !== 'A PÉ' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <h3 className="font-bold text-gray-700 mb-4 border-b pb-2">Seleção da Frota</h3>

              {formData.modalidade === 'VIATURA(REFORÇO)' ? (
                <div className="space-y-4">
                  <div className="bg-amber-50 p-3 rounded text-sm text-amber-800 border border-amber-200">
                    Como esta viatura de reforço não pertence à frota local, informe manualmente o prefixo. O checklist não será exigido neste caso.
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">Prefixo da viatura de reforço</label>
                      <input
                        type="text"
                        className={`w-full p-3 border rounded-lg bg-white uppercase focus:ring-2 focus:ring-[#004b23] ${erroReforco?.tipo === 'prefixo' ? 'border-red-500 border-2' : 'border-gray-300'}`}
                        value={formData.prefixoManualReforco || ''}
                        onChange={e => {
                          const novoValor = e.target.value.toUpperCase();
                          setFormData(prev => ({ ...prev, prefixoManualReforco: novoValor }));
                          // Validação em tempo real
                          const validacao = checkPrefixoPlacaEmFrota(novoValor, formData.placaManualReforco, viaturas);
                          setErroReforco(validacao.valid ? null : validacao);
                        }}
                        placeholder="Ex.: REFORÇO-01"
                      />
                      {erroReforco?.tipo === 'prefixo' && (
                        <p className="text-red-600 text-sm font-bold mt-2">⚠️ {erroReforco.message}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">Placa (opcional)</label>
                      <input
                        type="text"
                        className={`w-full p-3 border rounded-lg bg-white uppercase focus:ring-2 focus:ring-[#004b23] ${erroReforco?.tipo === 'placa' ? 'border-red-500 border-2' : 'border-gray-300'}`}
                        value={formData.placaManualReforco || ''}
                        onChange={e => {
                          const novoValor = e.target.value.toUpperCase();
                          setFormData(prev => ({ ...prev, placaManualReforco: novoValor }));
                          // Validação em tempo real
                          const validacao = checkPrefixoPlacaEmFrota(formData.prefixoManualReforco, novoValor, viaturas);
                          setErroReforco(validacao.valid ? null : validacao);
                        }}
                        placeholder="Ex.: ABC-1234"
                      />
                      {erroReforco?.tipo === 'placa' && (
                        <p className="text-red-600 text-sm font-bold mt-2">⚠️ {erroReforco.message}</p>
                      )}
                    </div>
                  </div>
                </div>
              ) : formData.modalidade === 'MOTOPATRULHAMENTO' ? (
                <div className="space-y-4">
                  <div className="bg-blue-50 p-3 rounded text-sm text-blue-800 mb-4 border border-blue-200">
                    Selecione a motocicleta correspondente a cada membro da equipe e informe o KM individual de cada moto.
                  </div>
                  {formData.equipe.map(membro => (
                    <div key={membro.id} className="border rounded-xl p-4 bg-gray-50 space-y-3">
                      <label className="block text-sm font-bold text-gray-700 mb-3">Moto do {membro.funcao} ({membro.nome || membro.matricula || 'PM'})</label>
                      <FleetCardSelector
                        vehicles={motosLivres}
                        value={formData.motosEquipe?.[membro.id]?.vtrId || ''}
                        onChange={(vehicleId) => {
                          const v = viaturas.find(vtr => vtr.id === vehicleId);
                          setFormData(prev => ({
                            ...prev,
                            motosEquipe: {
                              ...prev.motosEquipe,
                              [membro.id]: v ? { vtrId: v.id, prefixo: v.prefixo, placa: v.placa, kmAtual: '', kmProximaTroca: '', saldoCartao: '' } : null
                            }
                          }));
                        }}
                        label="Selecione"
                        typeFilter="MOTO"
                      />

                      {formData.motosEquipe?.[membro.id]?.vtrId && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3 pt-3 border-t border-gray-200">
                          <div>
                            <label className="block text-xs font-bold text-gray-600 uppercase mb-1">KM Atual desta moto</label>
                            <input
                              type="number"
                              className="w-full p-2 border rounded bg-white focus:ring-2 focus:ring-[#004b23]"
                              value={formData.motosEquipe[membro.id]?.kmAtual || ''}
                              onChange={(e) => {
                                setFormData(prev => ({
                                  ...prev,
                                  motosEquipe: {
                                    ...prev.motosEquipe,
                                    [membro.id]: { ...prev.motosEquipe[membro.id], kmAtual: e.target.value }
                                  }
                                }));
                              }}
                              placeholder="KM"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-gray-600 uppercase mb-1">KM Próx. Troca Óleo</label>
                            <input
                              type="number"
                              className="w-full p-2 border rounded bg-white focus:ring-2 focus:ring-[#004b23]"
                              value={formData.motosEquipe[membro.id]?.kmProximaTroca || ''}
                              onChange={(e) => {
                                setFormData(prev => ({
                                  ...prev,
                                  motosEquipe: {
                                    ...prev.motosEquipe,
                                    [membro.id]: { ...prev.motosEquipe[membro.id], kmProximaTroca: e.target.value }
                                  }
                                }));
                              }}
                              placeholder="KM"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Saldo do Cartão</label>
                            <input
                              type="text"
                              inputMode="numeric"
                              className="w-full p-2 border rounded bg-white focus:ring-2 focus:ring-[#004b23] font-bold text-green-700"
                              value={formData.motosEquipe[membro.id]?.saldoCartao || ''}
                              onChange={(e) => {
                                setFormData(prev => ({
                                  ...prev,
                                  motosEquipe: {
                                    ...prev.motosEquipe,
                                    [membro.id]: { ...prev.motosEquipe[membro.id], saldoCartao: formatCurrencyBRLInput(e.target.value) }
                                  }
                                }));
                              }}
                              placeholder="R$ 0,00"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3">Prefixo Principal da {formData.modalidade}</label>
                  <FleetCardSelector
                    vehicles={frotaLivres.filter(v => getVehicleTypeLabel(v.tipoVeiculo) === (formData.modalidade === 'MOTOPATRULHAMENTO' ? 'MOTO' : 'CARRO'))}
                    value={formData.vtrId}
                    onChange={(vehicleId) => {
                      const v = (viaturas || []).find(item => item.id === vehicleId);
                      if (v) setFormData(prev => ({ ...prev, vtrId: v.id, prefixo: v.prefixo, placa: v.placa }));
                      else setFormData(prev => ({ ...prev, vtrId: '', prefixo: '', placa: '' }));
                    }}
                    label="Selecione"
                    typeFilter="CARRO"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 border-t pt-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">KM Atual {formData.modalidade==='MOTOPATRULHAMENTO' && '(Moto Piloto 1)'}</label>
                  <input type="number" className="w-full p-3 border rounded-lg bg-white focus:ring-2 focus:ring-[#004b23]" value={formData.kmAtual} onChange={e=>setFormData({...formData, kmAtual: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">KM Próx. Troca Óleo</label>
                  <input type="number" className="w-full p-3 border rounded-lg bg-white focus:ring-2 focus:ring-[#004b23]" value={formData.kmProxima} onChange={e=>setFormData({...formData, kmProxima: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Saldo do Cartão</label>
                  <input type="text" inputMode="numeric"
                    className="w-full p-3 border rounded-lg bg-white focus:ring-2 focus:ring-[#004b23] font-bold text-green-700"
                    value={formData.saldoCartao} onChange={e =>
              setFormData({...formData, saldoCartao: formatCurrencyBRLInput(e.target.value)
                  })
                  }
                  placeholder="R$ 0,00"/>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Necessita Troca Imediata?</label>
                  <select className="w-full p-3 border rounded-lg bg-white focus:ring-2 focus:ring-[#004b23]" value={formData.trocaOleo} onChange={e=>setFormData({...formData, trocaOleo: e.target.value})}>
                    <option value="">Selecione</option><option value="Não">Não</option><option value="Sim">Sim</option>
                  </select>
                </div>
              </div>
            </div>

            {formData.modalidade !== 'VIATURA(REFORÇO)' && <div className="space-y-4 mt-6">
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-800 font-bold">
                ATENÇÃO! O Check List da VTR é de RESPONSABILIDADE EXCLUSIVA do MOTORISTA.
              </div>
              <h3 className="font-bold text-gray-700 mb-2 border-b pb-2"><Wrench className="inline mr-2"/> Inspeção Mecânica / Visual</h3>
              {Object.entries(formData.modalidade === 'MOTOPATRULHAMENTO' ? CHECKLIST_CATEGORIES_MOTO : CHECKLIST_CATEGORIES_VTR).map(([categoria, itens]) => (
                <div key={categoria} className="border rounded-lg overflow-hidden">
                  <div className="bg-gray-100 p-2 border-b font-bold text-gray-700 uppercase text-xs">{categoria}</div>
                  <div className="p-3 space-y-3">
                    {itens.map(item => (
                      <div key={item} className="flex flex-col md:flex-row md:items-center justify-between border-b pb-2 last:border-0 last:pb-0">
                        <span className="font-semibold text-gray-800 text-sm md:w-1/3 mb-2 md:mb-0">{item}</span>
                        <div className="flex space-x-2 md:w-1/3">
                          <label className={`flex-1 text-center py-1 rounded cursor-pointer border text-sm font-bold transition ${formData.itens[item]?.status === 'OK' ? 'bg-green-100 border-green-500 text-green-800' : 'bg-white text-gray-500'}`}>
                            <input type="radio" name={item} className="hidden" checked={formData.itens[item]?.status === 'OK'} onChange={() => handleItemChange(item, 'status', 'OK')} /> OK
                          </label>
                          <label className={`flex-1 text-center py-1 rounded cursor-pointer border text-sm font-bold transition ${formData.itens[item]?.status === 'Alterado' ? 'bg-red-100 border-red-500 text-red-800' : 'bg-white text-gray-500'}`}>
                            <input type="radio" name={item} className="hidden" checked={formData.itens[item]?.status === 'Alterado'} onChange={() => handleItemChange(item, 'status', 'Alterado')} /> Alterado
                          </label>
                        </div>
                        <div className="md:w-1/3 mt-2 md:mt-0 md:pl-2">
                          {formData.itens[item]?.status === 'Alterado' && (
                            <input type="text" placeholder="Avaria..." className="w-full p-1.5 border border-red-300 rounded focus:ring-red-500 text-xs uppercase" value={formData.itens[item]?.obs} onChange={(e) => handleItemChange(item, 'obs', e.target.value.toUpperCase())} />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>}

            <div className="flex justify-between mt-6">
              <button onClick={() => setStep(2)} className="text-gray-600 px-6 py-2 rounded font-bold border hover:bg-gray-50">⬅ Voltar</button>
              <button onClick={() => setStep(4)} className="bg-[#004b23] text-white px-6 py-2 rounded font-bold hover:bg-green-800 shadow">Fotos e Finalizar ➔</button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6 animate-fadeIn">

            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h3 className="font-bold text-blue-900 flex items-center mb-2"><Camera className="mr-2"/> Registro fotográfico de alterações ({formData.modalidade})</h3>
              {requiredPhotoItems.length === 0 ? (
                <div className="bg-green-50 text-green-800 p-4 rounded-lg border border-green-200 text-center font-bold mt-4">
                  <CheckCircle className="inline mr-2"/>
                  Não há alterações registradas. Não é necessário anexar fotos.
                </div>
              ) : (
                <>
                  <p className="text-sm text-blue-800 mb-6">Anexe uma foto para cada item marcado como alterado na inspeção.</p>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {requiredPhotoItems.map(angle => {
                      const foto = formData.fotos[angle];
                      return (
                        <div key={angle} className="relative h-40 rounded-lg border-2 border-dashed border-[#004b23] bg-white flex flex-col items-center justify-center overflow-hidden group shadow-sm transition hover:bg-green-50">
                          {foto ? (
                            <>
                              <img src={foto.url} alt={angle} className="w-full h-full object-cover" />
                              <div className="absolute inset-0 bg-black bg-opacity-60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition p-2">
                                <label className="bg-[#ffb703] text-[#004b23] px-3 py-2 rounded cursor-pointer font-bold text-xs shadow flex items-center">
                                  <Camera size={14} className="mr-1"/> Refazer Foto
                                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoUpload(e, angle)} />
                                </label>
                              </div>
                              <div className="absolute bottom-0 left-0 right-0 bg-[#004b23] bg-opacity-90 text-white font-semibold text-[10px] text-center p-1 truncate px-1">
                                <CheckCircle size={10} className="inline mr-1 text-[#ffb703]"/> {angle}
                              </div>
                            </>
                          ) : (
                            <label className="flex flex-col items-center justify-center w-full h-full cursor-pointer text-gray-500 hover:text-[#004b23] transition p-2 text-center">
                              <Plus size={32} className="mb-2 opacity-50"/>
                              <span className="text-[10px] font-bold leading-tight px-1">{angle}</span>
                              <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoUpload(e, angle)} />
                            </label>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </>
              )}
            </div>

            {temAlteracao && formData.modalidade !== 'POSTO FIXO' && formData.modalidade !== 'A PÉ' ? (
               <div className="bg-orange-50 p-4 rounded-lg border border-orange-200 mt-4">
                 <label className="block text-sm font-bold text-orange-800 mb-2">OUTRAS ALTERAÇÕES CONSTATADAS NÃO LISTADAS ACIMA:</label>
                 <textarea className="w-full p-3 border rounded-lg focus:ring-orange-500 bg-white uppercase" rows="3" value={formData.outrasAlteracoes || ''} onChange={e => setFormData({...formData, outrasAlteracoes: e.target.value.toUpperCase()})}></textarea>
               </div>
            ) : (
               <div className="bg-gray-100 p-4 rounded-lg text-justify text-[11px] text-gray-600 mt-4 leading-relaxed font-medium italic border-l-4 border-green-500">
                 {DECLARACAO_SEM_ALTERACAO}
               </div>
            )}

            <div className="bg-gray-50 p-6 rounded-lg text-center mt-6 border shadow-sm">
              <p className="text-gray-700 mb-4 font-bold text-sm">Ao Assumir o Serviço, o CMDE certifica digitalmente que a Equipe está ciente e concorda com os dados desta inspeção e termo de responsabilidade.</p>
              <button onClick={submitForm} className="bg-[#ffb703] text-[#004b23] text-xl font-bold px-8 py-4 rounded-xl shadow-lg hover:bg-yellow-400 w-full md:w-auto flex items-center justify-center mx-auto transition-transform hover:scale-105">
                <Shield className="mr-2"/> ASSUMIR E ENVIAR SERVIÇO
              </button>
            </div>

            <div className="flex justify-start mt-6">
              <button onClick={() => setStep(formData.modalidade === 'POSTO FIXO' || formData.modalidade === 'A PÉ' ? 2 : 3)} className="text-gray-600 px-6 py-2 rounded font-bold border hover:bg-gray-50">⬅ Voltar</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
