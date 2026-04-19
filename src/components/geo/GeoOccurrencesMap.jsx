import React, { useState, useRef, useEffect } from 'react';
import { parseCoordinates, ensureLeafletAssets } from '../../utils/geoUtils';

export default function GeoOccurrencesMap({ ocorrencias = [] }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerRef = useRef(null);
  const [leafletError, setLeafletError] = useState('');

  useEffect(() => {
    let cancelled = false;

    ensureLeafletAssets()
      .then((L) => {
        if (cancelled || !mapContainerRef.current || !L) return;

        if (!mapInstanceRef.current) {
          mapInstanceRef.current = L.map(mapContainerRef.current, { zoomControl: true }).setView([-3.6881, -40.3496], 11);
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap'
          }).addTo(mapInstanceRef.current);
        }

        if (layerRef.current) {
          layerRef.current.clearLayers();
        } else {
          layerRef.current = L.layerGroup().addTo(mapInstanceRef.current);
        }

        const markers = [];
        ocorrencias.forEach((item) => {
          const geo = item?.coordenadasGeograficas || parseCoordinates(item?.coordenadas);
          if (!geo) return;

          const marker = L.circleMarker([geo.lat, geo.lng], {
            radius: 7,
            weight: 2,
            color: '#312e81',
            fillColor: '#ffb703',
            fillOpacity: 0.85
          });

          const popup = `
            <div style="min-width:220px">
              <strong>${item.natureza || 'Ocorrência'}</strong><br/>
              <span><b>Data:</b> ${item.dataOcorrencia ? item.dataOcorrencia.split('-').reverse().join('/') : '-'} ${item.horaInicial || ''}</span><br/>
              <span><b>Local:</b> ${item.local || 'N/I'}</span><br/>
              <span><b>Município:</b> ${item.municipio || 'N/I'}</span><br/>
              <span><b>Duração:</b> ${item.duracaoOcorrenciaLabel || 'N/I'}</span><br/><span><b>Coord.:</b> ${geo.lat.toFixed(5)}, ${geo.lng.toFixed(5)}</span>
            </div>
          `;

          marker.bindPopup(popup);
          marker.addTo(layerRef.current);
          markers.push(marker);
        });

        if (markers.length > 0) {
          const group = L.featureGroup(markers);
          mapInstanceRef.current.fitBounds(group.getBounds().pad(0.25));
        } else {
          mapInstanceRef.current.setView([-3.6881, -40.3496], 11);
        }

        setTimeout(() => mapInstanceRef.current?.invalidateSize(), 150);
      })
      .catch((error) => {
        if (!cancelled) setLeafletError(error.message || 'Falha ao carregar o mapa.');
      });

    return () => {
      cancelled = true;
    };
  }, [ocorrencias]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  if (leafletError) {
    return <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">{leafletError}</div>;
  }

  return <div ref={mapContainerRef} className="w-full h-[420px] rounded-xl border border-indigo-200 overflow-hidden" />;
}
