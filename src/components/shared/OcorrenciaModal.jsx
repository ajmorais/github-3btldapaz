import React from 'react';
import { ClipboardList, Trash2, XCircle, FileText, Paperclip } from 'lucide-react';
import { parseCoordinates } from '../../utils/geoUtils';

export default function OcorrenciaModal({ data, onClose, isDev, onDelete }) {
  if (!data) return null;

  const coordenadas = data.coordenadasGeograficas || parseCoordinates(data.coordenadas);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4 pt-10 pb-10">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-4xl h-full flex flex-col overflow-hidden animate-fadeIn">
        <div className="bg-indigo-900 text-white p-4 flex justify-between items-center">
          <h2 className="font-bold text-lg flex items-center">
            <ClipboardList className="mr-2" />
            ROP - {data.natureza}
          </h2>

          <div className="flex space-x-3">
            {isDev && (
              <button
                onClick={() => {
                  if (window.confirm('Apagar?')) onDelete(data.id);
                }}
                className="hover:bg-red-600 bg-red-500 p-1.5 rounded transition shadow-sm text-white"
              >
                <Trash2 size={18} />
              </button>
            )}

            <button onClick={onClose} className="hover:bg-indigo-800 p-1.5 rounded transition">
              <XCircle size={24} />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-sm">
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4 bg-gray-50 dark:bg-gray-700 p-4 rounded-lg border">
            <div><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">01. Data</span><strong className="text-gray-800 dark:text-gray-100">{data.dataOcorrencia?.split('-').reverse().join('/')}</strong></div>
            <div><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">02/03. Horário</span><strong className="text-gray-800 dark:text-gray-100">{data.horaInicial} às {data.horaFinal}</strong></div>
            <div><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">04. Turno</span><strong className="text-gray-800 dark:text-gray-100">{data.turno}</strong></div>
            <div><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">Supervisor</span><strong className="text-gray-800 dark:text-gray-100">{data.supervisor || 'N/I'}</strong></div>
            <div><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">MIKE DA OCORRÊNCIA</span><strong className="text-gray-800 dark:text-gray-100">{data.mikeOcorrencia || 'N/I'}</strong></div>
            <div><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">07. Município</span><strong className="text-gray-800 dark:text-gray-100">{data.municipio}</strong></div>

            <div className="md:col-span-3"><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">05. Local</span><strong className="text-gray-800 dark:text-gray-100">{data.local}</strong></div>
            <div className="md:col-span-3">
              <span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">06. Coordenadas</span>
              <strong className="text-gray-800 dark:text-gray-100">{data.coordenadas || 'N/I'}</strong>
              {coordenadas && (
                <a
                  href={`https://www.google.com/maps?q=${coordenadas.lat},${coordenadas.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="block text-xs font-bold text-indigo-700 mt-1"
                >
                  Abrir ponto no mapa
                </a>
              )}
            </div>

            <div><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">08. Tipo Policiamento</span><strong className="text-gray-800 dark:text-gray-100">{data.tipoPoliciamento}</strong></div>
            <div><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">09. VTR</span><strong className="text-gray-800 dark:text-gray-100">{data.prefixo || 'N/I'}</strong></div>
            <div className="md:col-span-4"><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">10. HT / 15. Apoio</span><strong className="text-gray-800 dark:text-gray-100">HT: {data.ht || '-'} | Apoio: {data.apoio || '-'}</strong></div>

            <div><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">OPM</span><strong className="text-gray-800 dark:text-gray-100">{data.opm || 'N/I'}</strong></div>
            <div className="md:col-span-5"><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">Área de Atuação</span><strong className="text-gray-800 dark:text-gray-100">{data.areaAtuacao || 'N/I'}</strong></div>
          </div>

          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <h3 className="font-bold text-blue-900 mb-2 uppercase border-b border-blue-200 pb-1">Composição da Equipe (11 a 14)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {(data.equipe || []).map((eq, i) => {
                if (!eq.matricula) return null;
                return (
                  <div key={i} className="bg-white dark:bg-gray-800 p-2 rounded border border-blue-100 flex justify-between items-center">
                    <div>
                      <span className="text-[10px] text-blue-600 font-bold block">{eq.funcao}</span>
                      <span className="font-bold text-gray-800 dark:text-gray-100 text-xs">{eq.posto} {eq.nomeCompleto || eq.nome}</span>
                    </div>
                    <span className="text-[10px] text-gray-500 dark:text-gray-400 font-mono">Mat: {eq.matricula}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="font-bold text-lg border-b pb-1 mb-3 text-gray-800 dark:text-gray-100">17. Narrativa da Ocorrência</h3>
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded border text-gray-700 dark:text-gray-300 text-justify whitespace-pre-wrap leading-relaxed">
              {data.narrativa}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-orange-50 p-4 rounded border border-orange-200">
              <h4 className="font-bold text-orange-900 mb-2 border-b border-orange-200 pb-1">Apreensões</h4>
              <ul className="text-sm space-y-2">
                <li><strong className="text-orange-800">18. Material:</strong> {data.materialApresentado || '-'}</li>
                <li><strong className="text-orange-800">19. Veículos:</strong> {data.veiculos || '-'}</li>
                <li><strong className="text-orange-800">20. Armas:</strong> {data.armas || '-'}</li>
                <li><strong className="text-orange-800">21. Drogas:</strong> {data.entorpecentes || '-'}</li>
                <li><strong className="text-orange-800">22. Valores:</strong> <span className="text-green-700 font-bold">{data.valores || '-'}</span></li>
              </ul>
            </div>

            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded border border-gray-200 dark:border-gray-700">
              <h4 className="font-bold text-gray-700 dark:text-gray-300 mb-2 border-b pb-1">Envolvidos</h4>
              <div className="space-y-2">
                <div><strong className="text-gray-600 dark:text-gray-400 block text-xs">23. Vítimas/Envolvidos:</strong> <p>{data.envolvidos || '-'}</p></div>
                <div><strong className="text-gray-600 dark:text-gray-400 block text-xs">24. Suspeitos/Conduzidos:</strong> <p>{data.suspeitos || '-'}</p></div>
              </div>
            </div>
          </div>

          <div className="bg-indigo-50 p-4 rounded border border-indigo-200">
            <h4 className="font-bold text-indigo-900 mb-2 border-b border-indigo-200 pb-1">Desfecho e Procedimentos (25 a 30)</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><strong className="text-indigo-800 block text-xs">25. Procedimento:</strong> {data.procedimento}</div>
              <div><strong className="text-indigo-800 block text-xs">27. Situação Conduzido:</strong> {data.situacaoConduzido}</div>

              {data.anexoProcedimento && (
                <div className="col-span-2 mt-2 p-2 bg-white dark:bg-gray-800 rounded border border-indigo-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-700 flex items-center">
                    <FileText size={14} className="mr-1" />
                    Anexo do Procedimento: {data.anexoProcedimento.name}
                  </span>
                  {data.anexoProcedimento.type.includes('image') ? (
                    <a href={data.anexoProcedimento.url} target="_blank" rel="noreferrer" className="text-blue-500 hover:underline text-xs">Ver Imagem</a>
                  ) : (
                    <a href={data.anexoProcedimento.url} download={data.anexoProcedimento.name} className="text-blue-500 hover:underline text-xs">Download PDF</a>
                  )}
                </div>
              )}

              <div className="col-span-2"><strong className="text-indigo-800 block text-xs">26. Capitulação Legal:</strong> {data.capitulacao || '-'}</div>
              <div><strong className="text-indigo-800 block text-xs">28. Delegado:</strong> {data.delegado || '-'}</div>
              <div><strong className="text-indigo-800 block text-xs">29. Escrivão:</strong> {data.escrivao || '-'}</div>
              <div className="col-span-2"><strong className="text-indigo-800 block text-xs">30. Comentários:</strong> {data.comentarios || '-'}</div>
            </div>
          </div>

          {data.anexosGerais && data.anexosGerais.length > 0 && (
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded border border-gray-200 dark:border-gray-700 mt-4">
              <h3 className="font-bold text-gray-800 dark:text-gray-100 border-b pb-1 mb-3 flex items-center">
                <Paperclip size={18} className="mr-2" />
                Anexos Gerais
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {data.anexosGerais.map((anexo, index) => (
                  <div key={index} className="border rounded bg-white dark:bg-gray-800 overflow-hidden shadow-sm">
                    {anexo.type.includes('image') ? (
                      <img src={anexo.url} alt="Anexo" className="w-full h-32 object-cover border border-gray-200 dark:border-gray-700" />
                    ) : (
                      <div className="h-32 flex items-center justify-center bg-gray-100 text-gray-500 dark:text-gray-400 text-xs p-2 text-center border border-gray-200 dark:border-gray-700">
                        {anexo.name}
                        <br />
                        (Documento PDF/Arquivo no Sistema)
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}