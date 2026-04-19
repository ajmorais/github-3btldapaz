import React from 'react';
import { FileText, Trash2, XCircle, AlertTriangle, CheckCircle, Info, Wrench } from 'lucide-react';
import { CHECKLIST_CATEGORIES_VTR, CHECKLIST_CATEGORIES_MOTO } from '../../constants/checklist';
import { getServiceAuditLines } from '../../utils/serviceUtils';

export default function ServiceModal({ data, onClose, isDev, onDelete }) {
  if (!data) return null;
  const categoriasModal = data.modalidade === 'MOTOPATRULHAMENTO' ? CHECKLIST_CATEGORIES_MOTO : CHECKLIST_CATEGORIES_VTR;
  const temItens = data.itens && Object.keys(data.itens).length > 0;

  let vtrDisplay = data.prefixo || data.modalidade;
  if (data.modalidade === 'MOTOPATRULHAMENTO' && data.motosEquipe) {
    const prefixes = Object.values(data.motosEquipe).map(m => m?.prefixo).filter(Boolean);
    if (prefixes.length > 0) vtrDisplay = prefixes.join(' / ');
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4 pt-10 pb-10">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-4xl h-full flex flex-col overflow-hidden animate-fadeIn">
        <div className="bg-[#004b23] text-white p-4 flex justify-between items-center">
          <h2 className="font-bold text-lg flex items-center"><FileText className="mr-2"/> Entrada de Serviço - {vtrDisplay}</h2>
          <div className="flex space-x-3">
            {isDev && (
              <button onClick={() => { if(window.confirm('Apagar Serviço?')) onDelete(data.id) }} className="hover:bg-red-600 bg-red-500 p-1.5 rounded transition shadow-sm text-white" title="Apagar Registro"><Trash2 size={18}/></button>
            )}
            <button onClick={onClose} className="hover:bg-green-800 p-1.5 rounded transition"><XCircle size={24}/></button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-sm">

          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
             <h3 className="font-bold text-blue-900 mb-2 uppercase border-b border-blue-200 pb-1">Composição da Equipe</h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {(data.equipe || []).map((eq, i) => (
                  <div key={i} className="bg-white dark:bg-gray-800 p-2 rounded border border-blue-100 flex justify-between items-center">
                    <div>
                      <span className="text-[10px] text-blue-600 font-bold block">{eq.funcao}</span>
                      <span className="font-bold text-gray-800 dark:text-gray-100 text-xs">{eq.posto} {eq.nome}</span>
                    </div>
                    <span className="text-[10px] text-gray-500 dark:text-gray-400 font-mono">Mat: {eq.matricula}</span>
                  </div>
                ))}
             </div>
             {(data.trocaRegistrada || getServiceAuditLines(data).length > 0) && (
                <div className="mt-3 p-2 bg-orange-100 text-orange-800 text-xs rounded font-bold border border-orange-300">
                  <AlertTriangle size={14} className="inline mr-1 mb-0.5"/>
                  Auditoria: {((data.auditoriaLinhas && data.auditoriaLinhas.join(' | ')) || getServiceAuditLines(data).join(' | ')) || data.conflitoAudit || 'Comandante requisitou PMs de outro serviço ativo.'}
                </div>
             )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-gray-50 dark:bg-gray-700 p-4 rounded-lg border">
            <div><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">Data/Registro</span><strong className="text-gray-800 dark:text-gray-100">{data.date ? new Date(data.date).toLocaleString() : '--'}</strong></div>
            <div><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">Modalidade</span><strong className="text-gray-800 dark:text-gray-100">{data.modalidade}</strong></div>
            <div><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">OPM</span><strong className="text-gray-800 dark:text-gray-100">{data.opm}</strong></div>
            <div><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">Rádio HT</span><strong className="text-gray-800 dark:text-gray-100">{data.ht || 'N/I'}</strong></div>

            <div className="md:col-span-2"><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">Área de Atuação</span><strong className="text-gray-800 dark:text-gray-100">{data.areaAtuacao}</strong></div>
            <div><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">Turno / Tipo</span><strong className="text-gray-800 dark:text-gray-100">{data.turno} - {data.tipoServico}</strong></div>
            <div><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">Horário</span><strong className="text-blue-700 bg-blue-100 px-2 rounded">{data.horaInicial} às {data.horaFinal}</strong></div>

            {data.modalidade !== 'POSTO FIXO' && data.modalidade !== 'A PÉ' && (
              <>
                <div className="md:col-span-2"><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">Veículo(s)</span><strong className="text-gray-800 dark:text-gray-100">{vtrDisplay}</strong></div>
                <div><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">KM Atual</span><strong className="text-gray-800 dark:text-gray-100">{data.kmAtual}</strong></div>
                <div><span className="block text-xs text-gray-500 dark:text-gray-400 uppercase">Troca de Óleo?</span><strong className="text-gray-800 dark:text-gray-100">{data.trocaOleo} (Próx: {data.kmProxima})</strong></div>
                <div className="bg-gray-50 dark:bg-gray-700 border rounded-xl p-3">
                  <div className="text-[11px] uppercase font-bold text-gray-500 dark:text-gray-400 mb-1">Saldo do Cartão</div>
                  <div className="font-semibold text-green-700">{data?.saldoCartao || '-'}</div>
                </div>
              </>
            )}
          </div>

          {data.modalidade !== 'POSTO FIXO' && data.modalidade !== 'A PÉ' && (
            <div>
              <h3 className="font-bold text-lg border-b pb-1 mb-4 text-gray-800 dark:text-gray-100">Situação da Inspeção Veicular</h3>
              {!temItens ? (
                <div className="bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-100 p-4 rounded border border-gray-200 dark:border-gray-700">
                  <Info className="inline mr-2"/> Nenhum item inspecionado.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.entries(categoriasModal).map(([catName, catItems]) => {
                    const itensNaCategoria = catItems.filter(item => data.itens && data.itens[item]);
                    if (itensNaCategoria.length === 0) return null;
                    return (
                      <div key={catName} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm p-4 hover:shadow-md transition">
                        <h4 className="font-bold text-xs text-[#004b23] uppercase mb-3 border-b border-gray-100 pb-2 flex items-center">
                           <Wrench size={14} className="mr-2"/> {catName}
                        </h4>
                        <ul className="space-y-2">
                          {itensNaCategoria.map(item => {
                            const info = data.itens[item];
                            const isAlterado = info?.status === 'Alterado';
                            return (
                              <li key={item} className={`text-xs p-2 rounded flex justify-between items-start ${isAlterado ? 'bg-red-50 text-red-800 border border-red-100' : 'bg-green-50 text-green-800 border border-green-100'}`}>
                                <span className="font-semibold uppercase w-2/3 pr-2 flex items-center">
                                  {isAlterado ? <AlertTriangle size={12} className="mr-1 flex-shrink-0" /> : <CheckCircle size={12} className="mr-1 flex-shrink-0" />}
                                  {item}
                                </span>
                                <span className={`font-bold w-1/3 text-right ${isAlterado ? 'text-red-600' : 'text-green-600'}`}>
                                  {isAlterado ? (info.obs || 'AVARIA') : 'OK'}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              )}

              {data.outrasAlteracoes && (
                <div className="mt-4 p-4 bg-orange-50 border border-orange-200 rounded">
                  <strong className="text-orange-800 uppercase text-xs block mb-1">Outras Alterações Constatadas (Texto Livre):</strong>
                  <p className="text-gray-800 dark:text-gray-100">{data.outrasAlteracoes}</p>
                </div>
              )}
            </div>
          )}

          {data.fotos && Object.keys(data.fotos).length > 0 && (
            <div>
              <h3 className="font-bold text-lg border-b pb-1 mb-3 text-gray-800 dark:text-gray-100">Registro fotográfico de alterações</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {Object.keys(data.fotos).map(angle => {
                  const foto = data.fotos[angle];
                  if(!foto) return null;
                  return (
                    <div key={angle} className="border rounded bg-gray-50 dark:bg-gray-700 overflow-hidden">
                      <img src={foto.url} alt={angle} className="w-full h-32 object-cover" />
                      <div className="p-2 text-center text-xs font-bold text-gray-700 dark:text-gray-300 bg-gray-200">{angle}</div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <div className="mt-16 text-center break-inside-avoid">
             <div className="w-64 border-t border-black mx-auto mt-8 pt-2">
                <p className="font-bold uppercase text-sm">{data.equipe?.[0]?.posto} {data.equipe?.[0]?.nomeCompleto || data.equipe?.[0]?.nome || data.userName}</p>
                <p className="text-xs uppercase font-mono">Matrícula: {data.equipe?.[0]?.matricula || data.matricula}</p>
                <p className="text-[10px] font-bold mt-1 text-gray-600 dark:text-gray-400 uppercase">Comandante da Equipe</p>
             </div>
          </div>

        </div>
      </div>
    </div>
  );
}
