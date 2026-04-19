import React from 'react';

export default function Footer() {
  return (
    <footer className="bg-gray-900 dark:bg-black text-gray-300 dark:text-gray-400 text-xs border-t border-gray-700 dark:border-gray-800 mt-8">
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* SEÇÃO 1: 3º BPM */}
          <div className="border-b md:border-b-0 md:border-r border-gray-700 pb-4 md:pb-0 md:pr-4">
            <h3 className="text-gray-100 dark:text-gray-200 font-bold text-sm mb-2">
              QUARTEL DO 3º BPM
            </h3>
            <p className="text-gray-400 dark:text-gray-500 leading-relaxed text-xs">
              Rodovia Moésio Loiola De M. Júnior<br/>
              CE 179, S/N | Distrito Industrial<br/>
              Sobral/CE
            </p>
            <p className="mt-3 text-gray-400 dark:text-gray-500 text-xs">
              <span className="font-semibold text-gray-300 dark:text-gray-400">Fone:</span> (88) 3611.0484<br/>
              <span className="font-semibold text-gray-300 dark:text-gray-400">E-mail:</span> 3bpm@policiamilitar.ce.gov.br
            </p>
            <p className="mt-3 italic text-gray-500 dark:text-gray-600 font-semibold">
              "Raça de Fortes, Povo de Bravos"
            </p>
          </div>

          {/* SEÇÃO 2: INFORMAÇÕES DO SISTEMA */}
          <div className="border-b md:border-b-0 md:border-r border-gray-700 pb-4 md:pb-0 md:pr-4">
            <h3 className="text-gray-100 dark:text-gray-200 font-bold text-sm mb-2">
              SISTEMA OPERACIONAL
            </h3>
            <p className="text-gray-400 dark:text-gray-500 text-xs leading-relaxed">
              Plataforma de Gestão de Operações e Frota<br/>
              para o 3º Batalhão de Polícia Militar<br/>
              do Estado do Ceará.
            </p>
            <p className="mt-3 text-gray-500 dark:text-gray-600 text-xs">
              © 2026 - 3º BPM PMCE<br/>
              Todos os direitos reservados.
            </p>
          </div>

          {/* SEÇÃO 3: DESENVOLVEDOR (DISCRETA) */}
          <div>
            <h3 className="text-gray-500 dark:text-gray-600 font-semibold text-xs mb-2">
              DESENVOLVIDO POR
            </h3>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-gradient-to-br from-gray-700 to-gray-800 rounded opacity-60 flex items-center justify-center text-gray-500 dark:text-gray-600 text-xs font-bold">
                P1-P3
              </div>
              <span className="text-gray-500 dark:text-gray-600 text-xs">
                Equipe de Desenvolvimento do 3ºBPM
              </span>
            </div>
            <p className="text-gray-600 dark:text-gray-700 text-xs mt-2">
              <span className="text-gray-500 dark:text-gray-600">Automatizando o futuro.<br/>Escalando resultados.</span>
            </p>
          </div>
        </div>

        {/* LINHA FINAL */}
        <div className="border-t border-gray-700 dark:border-gray-800 mt-4 pt-4 text-center text-gray-500 dark:text-gray-700 text-xs">
          <p>
            Sistema desenvolvido com foco em eficiência operacional e segurança dos dados.
          </p>
        </div>
      </div>
    </footer>
  );
}
