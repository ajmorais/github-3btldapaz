import React, { useMemo } from 'react';
import { parseCoordinates, buildGeoHotspotKey } from '../../utils/geoUtils';
import GeoOccurrencesMap from './GeoOccurrencesMap';

export default function GeoOccurrenceAnalytics({ ocorrencias = [] }) {
  const ocorrenciasGeorreferenciadas = useMemo(() => {
    return (ocorrencias || [])
      .map(item => {
        const geo = item?.coordenadasGeograficas || parseCoordinates(item?.coordenadas);
        return geo ? { ...item, geo } : null;
      })
      .filter(Boolean);
  }, [ocorrencias]);

  const hotspots = useMemo(() => {
    const grouped = ocorrenciasGeorreferenciadas.reduce((acc, item) => {
      const key = buildGeoHotspotKey(item.geo);
      if (!key) return acc;
      if (!acc[key]) {
        acc[key] = {
          key,
          lat: Number(item.geo.lat.toFixed(3)),
          lng: Number(item.geo.lng.toFixed(3)),
          total: 0,
          naturezas: {},
          municipios: {},
          exemplos: []
        };
      }
      acc[key].total += 1;
      acc[key].naturezas[item.natureza || 'SEM NATUREZA'] = (acc[key].naturezas[item.natureza || 'SEM NATUREZA'] || 0) + 1;
      acc[key].municipios[item.municipio || 'N/I'] = (acc[key].municipios[item.municipio || 'N/I'] || 0) + 1;
      if (acc[key].exemplos.length < 3) acc[key].exemplos.push(item.local || 'Local não informado');
      return acc;
    }, {});

    return Object.values(grouped)
      .map(item => ({
        ...item,
        naturezaPredominante: Object.entries(item.naturezas).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/I',
        municipioPredominante: Object.entries(item.municipios).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/I'
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);
  }, [ocorrenciasGeorreferenciadas]);

  const naturezasGeograficas = useMemo(() => {
    return Object.entries(
      ocorrenciasGeorreferenciadas.reduce((acc, item) => {
        const key = item.natureza || 'SEM NATUREZA';
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {})
    )
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [ocorrenciasGeorreferenciadas]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-indigo-200 shadow-sm">
          <p className="text-[11px] font-bold uppercase text-indigo-700">Ocorrências mapeadas</p>
          <div className="text-3xl font-black text-indigo-900 mt-1">{ocorrenciasGeorreferenciadas.length}</div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Registros com latitude e longitude válidas.</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-indigo-200 shadow-sm">
          <p className="text-[11px] font-bold uppercase text-indigo-700">Pontos quentes</p>
          <div className="text-3xl font-black text-indigo-900 mt-1">{hotspots.length}</div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Agrupamento aproximado por área geográfica.</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-indigo-200 shadow-sm">
          <p className="text-[11px] font-bold uppercase text-indigo-700">Natureza líder no mapa</p>
          <div className="text-base font-black text-indigo-900 mt-2">{naturezasGeograficas[0]?.[0] || 'Sem dados'}</div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{naturezasGeograficas[0]?.[1] || 0} ocorrência(s) georreferenciada(s).</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-indigo-200 shadow-sm">
          <h3 className="text-sm font-bold text-indigo-900 uppercase mb-3">Top áreas mapeadas</h3>
          <div className="space-y-3">
            {hotspots.length === 0 && <p className="text-sm text-gray-500 dark:text-gray-400">Nenhuma ocorrência com coordenadas válidas para consolidar.</p>}
            {hotspots.map((item, index) => (
              <div key={item.key} className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 bg-gray-50 dark:bg-gray-700">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase text-indigo-700">#{index + 1} • {item.municipioPredominante}</p>
                    <h4 className="font-bold text-gray-800 dark:text-gray-100">{item.naturezaPredominante}</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Centro aproximado: {item.lat.toFixed(3)}, {item.lng.toFixed(3)}</p>
                  </div>
                  <span className="text-2xl font-black text-indigo-900">{item.total}</span>
                </div>
                {item.exemplos.length > 0 && <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">Ex.: {item.exemplos.join(' | ')}</p>}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-indigo-200 shadow-sm">
          <h3 className="text-sm font-bold text-indigo-900 uppercase mb-3">Naturezas mais recorrentes no mapa</h3>
          <div className="space-y-3">
            {naturezasGeograficas.length === 0 && <p className="text-sm text-gray-500 dark:text-gray-400">Sem ocorrências georreferenciadas para análise estatística.</p>}
            {naturezasGeograficas.map(([natureza, total]) => (
              <div key={natureza} className="flex items-center justify-between rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700 px-3 py-3">
                <span className="text-sm font-bold text-gray-800 dark:text-gray-100 pr-3">{natureza}</span>
                <span className="text-xl font-black text-indigo-900">{total}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <GeoOccurrencesMap ocorrencias={ocorrenciasGeorreferenciadas} />
    </div>
  );
}
