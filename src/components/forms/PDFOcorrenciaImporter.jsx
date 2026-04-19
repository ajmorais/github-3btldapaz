import React, { useState } from 'react';
import { Upload, FileText, CheckCircle, XCircle, AlertCircle, MapPin, Loader } from 'lucide-react';
import { extractOcorrenciaFromPDF, mapExtractedDataToForm, isValidCoordinates } from '../../utils/pdfOcrExtractor';

export default function PDFOcorrenciaImporter({ onSave, setView, showToast }) {
  const [step, setStep] = useState(1); // 1: Upload, 2: Review, 3: Maps Preview
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [extractedData, setExtractedData] = useState(null);
  const [formattedData, setFormattedData] = useState(null);
  const [mapUrl, setMapUrl] = useState(null);
  const [error, setError] = useState(null);
  const [editingData, setEditingData] = useState(null);

  const apiKey = process.env.REACT_APP_CLAUDE_API_KEY;
  const hasApiKey = !!apiKey && apiKey.trim().length > 0;

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const droppedFiles = e.dataTransfer.files;
    if (droppedFiles.length > 0) {
      processFile(droppedFiles[0]);
    }
  };

  const handleFileInput = (e) => {
    const selectedFiles = e.target.files;
    if (selectedFiles.length > 0) {
      processFile(selectedFiles[0]);
    }
  };

  const processFile = async (pdfFile) => {
    // Validação básica
    if (pdfFile.type !== 'application/pdf') {
      setError('❌ Arquivo deve ser um PDF válido');
      showToast('Apenas arquivos PDF são permitidos', 'error');
      return;
    }

    if (pdfFile.size > 10 * 1024 * 1024) { // 10MB
      setError('❌ Arquivo muito grande (máx: 10MB)');
      showToast('O PDF deve ter no máximo 10MB', 'error');
      return;
    }

    setFile(pdfFile);
    setError(null);
    setLoading(true);

    try {
      // Ler arquivo como base64
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64String = event.target.result.split(',')[1]; // Remove data:application/pdf;base64,

        showToast('📊 Processando PDF com Claude Vision...', 'info');

        // Chamar Claude Vision API
        const result = await extractOcorrenciaFromPDF(base64String, apiKey);

        setLoading(false);

        if (!result.success) {
          setError(`❌ ${result.error}`);
          showToast(`Erro: ${result.error}`, 'error');
          return;
        }

        setExtractedData(result.data);
        const mapped = mapExtractedDataToForm(result.data);
        setFormattedData(mapped);
        setEditingData(mapped);

        // Preparar URL do Google Maps se coordenadas estão disponíveis
        if (mapped.coordenadas) {
          const coords = mapped.coordenadas.split(',').map(c => c.trim());
          if (coords.length === 2 && isValidCoordinates(coords[0], coords[1])) {
            const mapsUrl = `https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3951.358234765532!2d${coords[1]}!3d${coords[0]}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zOC4xNDI0IFMs0p0gMzYuODU2OyBXIg!5e0!3m2!1spt-BR!2sbr`;
            setMapUrl(mapsUrl);
          }
        }

        setStep(2);
        showToast('✅ PDF processado com sucesso!', 'success');
      };
      reader.readAsDataURL(pdfFile);
    } catch (err) {
      setLoading(false);
      setError(`❌ Erro ao processar arquivo: ${err.message}`);
      showToast(`Erro: ${err.message}`, 'error');
    }
  };

  const handleFieldChange = (field, value) => {
    setEditingData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSaveToSystem = () => {
    if (!editingData.narrativa) {
      showToast('⚠️ A Narrativa da Ocorrência é obrigatória!', 'error');
      return;
    }

    // Preparar dados para salvar no sistema (remove campos extras)
    const dataToSave = {
      ...editingData,
      // Os campos de metadados serão salvos junto com a ocorrência
    };

    onSave(dataToSave);
    showToast('✅ Ocorrência importada e salva no sistema!', 'success');
    setStep(1);
    setFile(null);
    setExtractedData(null);
    setFormattedData(null);
    setEditingData(null);
    setError(null);
  };

  const handleCancel = () => {
    setStep(1);
    setFile(null);
    setExtractedData(null);
    setFormattedData(null);
    setEditingData(null);
    setError(null);
    setError(null);
  };

  // STEP 1: Upload
  if (step === 1) {
    return (
      <div className="max-w-4xl mx-auto pb-20">
        <div className="bg-gradient-to-r from-emerald-900 to-emerald-700 text-white p-8 rounded-t-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold mb-2">📄 Importar ROP em PDF</h2>
              <p className="text-emerald-100">Carregue um Relatório de Ocorrência Policial em PDF e o sistema extrairá os dados automaticamente</p>
            </div>
            <FileText size={50} className="text-emerald-300 opacity-80" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-8 rounded-b-xl shadow-md border border-gray-200 dark:border-gray-700">
          {!hasApiKey && (
            <div className="mb-6 bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-700 p-4 rounded-lg">
              <div className="flex gap-3">
                <XCircle size={24} className="text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-red-900 dark:text-red-100 mb-2">⚠️ API Key não configurada</h4>
                  <p className="text-sm text-red-800 dark:text-red-200 mb-2">Para usar a importação inteligente de PDF, você precisa adicionar sua Claude API Key.</p>
                  <ol className="text-sm text-red-800 dark:text-red-200 list-decimal list-inside space-y-1 mb-2">
                    <li>Vá para <a href="https://console.anthropic.com/account/keys" target="_blank" rel="noopener noreferrer" className="underline font-bold">console.anthropic.com</a></li>
                    <li>Copie sua API Key (começa com <code className="bg-red-100 dark:bg-red-800 px-1 rounded">sk-ant-</code>)</li>
                    <li>Cole em <code className="bg-red-100 dark:bg-red-800 px-1 rounded">REACT_APP_CLAUDE_API_KEY</code> no Stackblitz (env)</li>
                    <li>Recarregue a página</li>
                  </ol>
                  <p className="text-xs text-red-700 dark:text-red-300">A API é gratuita para os primeiros créditos. Custo aprox: $0.01-0.03 por PDF.</p>
                </div>
              </div>
            </div>
          )}
          <div
            onDragOver={hasApiKey ? handleDragOver : null}
            onDrop={hasApiKey ? handleDrop : null}
            className={`border-3 border-dashed rounded-lg p-12 text-center transition ${
              hasApiKey
                ? 'border-emerald-300 dark:border-emerald-600 bg-emerald-50 dark:bg-gray-700 cursor-pointer hover:bg-emerald-100 dark:hover:bg-gray-600'
                : 'border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 cursor-not-allowed opacity-60'
            }`}
          >
            <Upload size={48} className={`mx-auto mb-4 ${hasApiKey ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-400 dark:text-gray-500'}`} />
            <h3 className={`text-xl font-bold mb-2 ${hasApiKey ? 'text-gray-800 dark:text-gray-100' : 'text-gray-500 dark:text-gray-400'}`}>
              {hasApiKey ? 'Arraste o PDF aqui' : 'Configure a API Key primeiro'}
            </h3>
            <p className={`mb-4 ${hasApiKey ? 'text-gray-600 dark:text-gray-400' : 'text-gray-500 dark:text-gray-400'}`}>
              {hasApiKey ? 'ou clique para selecionar um arquivo' : 'Veja as instruções acima para configurar'}
            </p>

            {hasApiKey && (
              <>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleFileInput}
                  className="hidden"
                  id="pdf-input"
                  disabled={!hasApiKey}
                />
                <label
                  htmlFor="pdf-input"
                  className="inline-block px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer transition"
                >
                  📁 Selecionar PDF
                </label>
              </>
            )}

            <p className={`text-xs mt-4 ${hasApiKey ? 'text-gray-500 dark:text-gray-400' : 'text-gray-400 dark:text-gray-500'}`}>
              Máximo 10MB • Formato: PDF
            </p>
          </div>

          <div className="mt-8 bg-blue-50 dark:bg-gray-700 border border-blue-200 dark:border-blue-800 p-4 rounded-lg">
            <div className="flex gap-3">
              <AlertCircle size={24} className="text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-blue-900 dark:text-blue-100 mb-1">Como funciona?</h4>
                <ol className="text-sm text-blue-800 dark:text-blue-200 space-y-1 list-decimal list-inside">
                  <li>Carregue o PDF do ROP (Relatório de Ocorrência Policial)</li>
                  <li>O sistema usará Inteligência Artificial (Claude Vision) para extrair os dados</li>
                  <li>Revise e edite os dados extraídos se necessário</li>
                  <li>Pré-visualize o local no mapa (se coordenadas estiverem presentes)</li>
                  <li>Salve a ocorrência no sistema</li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // STEP 2: Review & Edit
  if (step === 2 && editingData) {
    return (
      <div className="max-w-5xl mx-auto pb-20">
        <div className="bg-gradient-to-r from-indigo-900 to-indigo-700 text-white p-8 rounded-t-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold mb-2">✅ Dados Extraídos do PDF</h2>
              <p className="text-indigo-100">Revise e edite as informações extraídas antes de salvar no sistema</p>
            </div>
            <CheckCircle size={50} className="text-emerald-300" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-8 rounded-b-xl shadow-md border border-gray-200 dark:border-gray-700 space-y-6">

          {/* METADADOS */}
          <div className="border-b pb-6">
            <h3 className="text-lg font-bold text-indigo-900 dark:text-indigo-200 mb-4">📋 Metadados do ROP</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase">ROP Nº</label>
                <input
                  type="text"
                  value={editingData.ropNumero || ''}
                  onChange={(e) => handleFieldChange('ropNumero', e.target.value)}
                  className="w-full mt-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase">Nº CIOPS</label>
                <input
                  type="text"
                  value={editingData.ciopsNumero || ''}
                  onChange={(e) => handleFieldChange('ciopsNumero', e.target.value)}
                  className="w-full mt-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase">Nº PROC. PC</label>
                <input
                  type="text"
                  value={editingData.procPcNumero || ''}
                  onChange={(e) => handleFieldChange('procPcNumero', e.target.value)}
                  className="w-full mt-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>
            </div>
          </div>

          {/* DADOS GERAIS */}
          <div className="border-b pb-6">
            <h3 className="text-lg font-bold text-indigo-900 dark:text-indigo-200 mb-4">📅 Dados Gerais</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase">Data</label>
                <input
                  type="date"
                  value={editingData.dataOcorrencia || ''}
                  onChange={(e) => handleFieldChange('dataOcorrencia', e.target.value)}
                  className="w-full mt-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase">Turno</label>
                <input
                  type="text"
                  value={editingData.turno || ''}
                  onChange={(e) => handleFieldChange('turno', e.target.value)}
                  className="w-full mt-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase">Hora Inicial</label>
                <input
                  type="time"
                  value={editingData.horaInicial || ''}
                  onChange={(e) => handleFieldChange('horaInicial', e.target.value)}
                  className="w-full mt-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase">Hora Final</label>
                <input
                  type="time"
                  value={editingData.horaFinal || ''}
                  onChange={(e) => handleFieldChange('horaFinal', e.target.value)}
                  className="w-full mt-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase">Local (Endereço)</label>
                <input
                  type="text"
                  value={editingData.local || ''}
                  onChange={(e) => handleFieldChange('local', e.target.value.toUpperCase())}
                  className="w-full mt-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase">Município</label>
                <input
                  type="text"
                  value={editingData.municipio || ''}
                  onChange={(e) => handleFieldChange('municipio', e.target.value)}
                  className="w-full mt-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase">Natureza</label>
                <input
                  type="text"
                  value={editingData.natureza || ''}
                  onChange={(e) => handleFieldChange('natureza', e.target.value)}
                  className="w-full mt-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase">Coordenadas (lat, lng)</label>
                <input
                  type="text"
                  value={editingData.coordenadas || ''}
                  onChange={(e) => handleFieldChange('coordenadas', e.target.value)}
                  className="w-full mt-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                  placeholder="-3.6881, -40.3496"
                />
              </div>
            </div>
          </div>

          {/* PESSOAL */}
          <div className="border-b pb-6">
            <h3 className="text-lg font-bold text-indigo-900 dark:text-indigo-200 mb-4">👤 Pessoal</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase">Supervisor</label>
                <input
                  type="text"
                  value={editingData.supervisor || ''}
                  onChange={(e) => handleFieldChange('supervisor', e.target.value.toUpperCase())}
                  className="w-full mt-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase">Escrivão</label>
                <input
                  type="text"
                  value={editingData.escrivao || ''}
                  onChange={(e) => handleFieldChange('escrivao', e.target.value.toUpperCase())}
                  className="w-full mt-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                />
              </div>
            </div>
          </div>

          {/* NARRATIVA */}
          <div className="border-b pb-6">
            <h3 className="text-lg font-bold text-indigo-900 dark:text-indigo-200 mb-4">📝 Narrativa da Ocorrência</h3>
            <textarea
              value={editingData.narrativa || ''}
              onChange={(e) => handleFieldChange('narrativa', e.target.value)}
              rows={6}
              className="w-full p-3 border rounded font-mono text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
            />
            {!editingData.narrativa && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-2">⚠️ Narrativa é obrigatória</p>
            )}
          </div>

          {/* MAPA PREVIEW */}
          {mapUrl && (
            <div className="border-b pb-6">
              <h3 className="text-lg font-bold text-indigo-900 dark:text-indigo-200 mb-4 flex items-center gap-2">
                <MapPin size={20} />
                Localização no Mapa
              </h3>
              <iframe
                width="100%"
                height="400"
                src={mapUrl}
                frameBorder="0"
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="rounded-lg"
              />
            </div>
          )}

          {/* BOTÕES */}
          <div className="flex gap-3 pt-6">
            <button
              onClick={handleCancel}
              className="flex-1 px-6 py-3 bg-gray-400 hover:bg-gray-500 text-white font-bold rounded-lg transition"
            >
              ❌ Cancelar
            </button>
            <button
              onClick={() => {
                setStep(1);
                setFile(null);
                setExtractedData(null);
                setFormattedData(null);
                setEditingData(null);
              }}
              className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition"
            >
              🔄 Carregar outro PDF
            </button>
            <button
              onClick={handleSaveToSystem}
              disabled={!editingData.narrativa}
              className="flex-1 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white font-bold rounded-lg transition"
            >
              ✅ Salvar no Sistema
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Loading
  if (loading) {
    return (
      <div className="max-w-4xl mx-auto pb-20">
        <div className="bg-gradient-to-r from-purple-900 to-purple-700 text-white p-8 rounded-t-xl shadow-lg">
          <h2 className="text-3xl font-bold mb-2">⏳ Processando PDF...</h2>
        </div>
        <div className="bg-white dark:bg-gray-800 p-12 rounded-b-xl shadow-md border border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center min-h-80">
          <Loader size={48} className="text-purple-600 dark:text-purple-400 animate-spin mb-4" />
          <p className="text-lg font-bold text-gray-700 dark:text-gray-300 text-center">
            Analisando o PDF com Claude Vision AI...<br />
            <span className="text-sm text-gray-600 dark:text-gray-400 mt-2 block">Isso pode levar alguns segundos</span>
          </p>
        </div>
      </div>
    );
  }

  return null;
}
