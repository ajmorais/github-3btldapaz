import React from 'react';
import { MapPin, XCircle } from 'lucide-react';
import { buildMissionMessage } from '../../rules/eventRules';

export default function MissionActiveOverlay({ context, onClose }) {
  const eventos = Array.isArray(context?.eventos) ? context.eventos : [];

  return (
    <div className="fixed inset-0 z-[120] bg-black/70 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-orange-600 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-xl font-black uppercase">Missão ativa na área</h3>
            <p className="text-sm text-orange-100">
              Evento identificado automaticamente para a sua área de atuação.
            </p>
          </div>

          <button onClick={onClose} className="bg-white dark:bg-gray-800/15 hover:bg-white dark:bg-gray-800/25 rounded-full p-2">
            <XCircle size={22} />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {eventos.map((evento, idx) => {
            const mapaUrl = evento?.endereco
              ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(evento.endereco)}`
              : null;

            return (
              <div
                key={evento.id || idx}
                className="border border-orange-200 bg-orange-50 rounded-xl p-4 space-y-3"
              >
                <p className="text-sm font-semibold text-orange-900">
                  {buildMissionMessage(evento)}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="block text-[11px] uppercase font-bold text-orange-700">Evento</span>
                    <strong>{evento.nomeEvento || '-'}</strong>
                  </div>

                  <div>
                    <span className="block text-[11px] uppercase font-bold text-orange-700">Natureza</span>
                    <strong>{evento.naturezaEvento || '-'}</strong>
                  </div>

                  <div>
                    <span className="block text-[11px] uppercase font-bold text-orange-700">Município</span>
                    <strong>{evento.municipio || '-'}</strong>
                  </div>

                  <div>
                    <span className="block text-[11px] uppercase font-bold text-orange-700">Período</span>
                    <strong>{evento.dataInicial || '-'} até {evento.dataFinal || '-'}</strong>
                  </div>

                  <div className="md:col-span-2">
                    <span className="block text-[11px] uppercase font-bold text-orange-700">Endereço</span>
                    {mapaUrl ? (
                      <a
                        href={mapaUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-bold text-blue-700 underline inline-flex items-center gap-1"
                      >
                        <MapPin size={14} />
                        {evento.endereco}
                      </a>
                    ) : (
                      <strong>{evento.endereco || '-'}</strong>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          <div className="flex justify-end">
            <button
              onClick={onClose}
              className="bg-[#004b23] text-white font-bold px-5 py-2 rounded-lg hover:bg-green-800"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}