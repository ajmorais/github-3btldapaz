import React, { useEffect, useState } from 'react';
import { Activity, Car } from 'lucide-react';
import {
  buildFleetCardTree,
  getVehicleTypeLabel,
} from '../../rules/fleetRules';
import {
  getVehicleUsageScore,
  registerVehicleUsage,
} from '../../utils/storageUtils';

export default function FleetCardSelector({
  vehicles = [],
  value = '',
  onChange,
  label = 'Selecione',
  typeFilter = null,
}) {
  const filteredVehicles = typeFilter
    ? vehicles.filter((v) => getVehicleTypeLabel(v.tipoVeiculo) === typeFilter)
    : vehicles;

  const tree = buildFleetCardTree(filteredVehicles);

  const [selectedType, setSelectedType] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!value) return;

    const selectedVehicle =
      filteredVehicles.find((v) => v.id === value) ||
      vehicles.find((v) => v.id === value);

    if (!selectedVehicle) return;

    setSelectedType(getVehicleTypeLabel(selectedVehicle.tipoVeiculo));
    setSelectedModel((selectedVehicle.modelo || 'SEM MODELO').toUpperCase());
  }, [value, filteredVehicles, vehicles]);

  useEffect(() => {
    if (!tree.some((node) => node.tipo === selectedType)) {
      setSelectedType('');
      setSelectedModel('');
    }
  }, [tree, selectedType]);

  const normalizedSearch = (searchTerm || '').trim().toUpperCase();
  const selectedTypeNode = tree.find((node) => node.tipo === selectedType);

  const visibleModels = selectedTypeNode
    ? [...selectedTypeNode.modelos]
        .filter((node) => {
          if (!normalizedSearch) return true;
          if (node.modelo.includes(normalizedSearch)) return true;

          return node.vehicles.some((vehicle) =>
            `${vehicle.prefixo || ''} ${vehicle.placa || ''}`
              .toUpperCase()
              .includes(normalizedSearch)
          );
        })
        .sort((a, b) => {
          const scoreA = Math.max(...a.vehicles.map((v) => getVehicleUsageScore(v).model), 0);
          const scoreB = Math.max(...b.vehicles.map((v) => getVehicleUsageScore(v).model), 0);
          if (scoreA !== scoreB) return scoreB - scoreA;
          return a.modelo.localeCompare(b.modelo, 'pt-BR');
        })
    : [];

  const selectedModelNode =
    visibleModels.find((node) => node.modelo === selectedModel) ||
    selectedTypeNode?.modelos.find((node) => node.modelo === selectedModel);

  const visibleVehicles = [...(selectedModelNode?.vehicles || [])]
    .filter((vehicle) => {
      if (!normalizedSearch) return true;
      return `${vehicle.prefixo || ''} ${vehicle.placa || ''} ${vehicle.modelo || ''}`
        .toUpperCase()
        .includes(normalizedSearch);
    })
    .sort((a, b) => {
      const scoreA = getVehicleUsageScore(a).vehicle;
      const scoreB = getVehicleUsageScore(b).vehicle;
      if (scoreA !== scoreB) return scoreB - scoreA;
      return `${a.prefixo || ''} ${a.placa || ''}`.localeCompare(
        `${b.prefixo || ''} ${b.placa || ''}`,
        'pt-BR'
      );
    });

  const selectedVehicle = filteredVehicles.find((vehicle) => vehicle.id === value) || null;

  const modelOptions = visibleModels.map((node) => ({
    value: node.modelo,
    label: `${node.modelo}${
      Math.max(...node.vehicles.map((v) => getVehicleUsageScore(v).model), 0) > 0 ? ' ★' : ''
    }`,
  }));

  const vehicleOptions = visibleVehicles.map((vehicle) => ({
    value: vehicle.id,
    label: `${vehicle.prefixo || 'SEM PREFIXO'} - ${vehicle.placa || 'SEM PLACA'}${
      getVehicleUsageScore(vehicle).vehicle > 0 ? ' ★' : ''
    }`,
  }));

  return (
    <div className="space-y-4 rounded-2xl border border-gray-200 dark:border-gray-700 bg-gradient-to-b from-white to-gray-50 p-4 md:p-5 shadow-sm">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Tipo em card, depois modelo e prefixo/placa em seleção rápida para uso no celular.
          </p>
        </div>

        {selectedVehicle && (
          <button
            type="button"
            onClick={() => {
              setSelectedType('');
              setSelectedModel('');
              setSearchTerm('');
              onChange('');
            }}
            className="rounded-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-1.5 text-xs font-bold text-gray-700 dark:text-gray-300 shadow-sm hover:bg-gray-50 dark:bg-gray-700"
          >
            Limpar seleção
          </button>
        )}
      </div>

      <div className="rounded-2xl border border-dashed border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800/80 p-3 md:p-4">
        <div className="flex flex-wrap gap-2 text-[11px] font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          <span className={`rounded-full px-3 py-1 ${selectedType ? 'bg-[#004b23] text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'}`}>
            {selectedType || '1. Tipo'}
          </span>

          <span className={`rounded-full px-3 py-1 ${selectedModel ? 'bg-indigo-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'}`}>
            {selectedModel || '2. Modelo'}
          </span>

          <span className={`rounded-full px-3 py-1 ${selectedVehicle ? 'bg-[#ffb703] text-[#004b23]' : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'}`}>
            {selectedVehicle
              ? `${selectedVehicle.prefixo || 'SEM PREFIXO'} - ${selectedVehicle.placa || 'SEM PLACA'}`
              : '3. Prefixo - Placa'}
          </span>
        </div>

        <div className="mt-3">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value.toUpperCase())}
            placeholder={selectedType ? 'Buscar modelo, prefixo ou placa...' : 'Escolha o tipo para continuar...'}
            disabled={!selectedType}
            className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm uppercase shadow-sm focus:border-[#004b23] focus:outline-none focus:ring-2 focus:ring-green-100 disabled:cursor-not-allowed disabled:bg-gray-100 dark:bg-gray-700"
          />
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <div className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">1. Tipo</div>
          <div className="text-[11px] text-gray-400">Toque para abrir os modelos</div>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-2">
          {tree.map((node) => {
            const isSelected = selectedType === node.tipo;
            const isMoto = node.tipo === 'MOTO';

            return (
              <button
                type="button"
                key={node.tipo}
                onClick={() => {
                  setSelectedType(node.tipo);
                  setSelectedModel('');
                  if (value) onChange('');
                }}
                className={`group rounded-2xl border p-4 md:p-5 text-left shadow-sm transition active:scale-[0.99] ${
                  isSelected
                    ? 'border-[#004b23] bg-green-50 ring-2 ring-green-100'
                    : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:bg-gray-700'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className={`text-base md:text-lg font-bold ${isSelected ? 'text-[#004b23]' : 'text-gray-800 dark:text-gray-100'}`}>
                      {node.tipo}
                    </div>
                    <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {node.modelos.length} modelo(s) disponível(is)
                    </div>
                  </div>

                  <div className={`rounded-2xl p-3 ${isSelected ? 'bg-white dark:bg-gray-800 text-[#004b23]' : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 group-hover:bg-gray-200'}`}>
                    {isMoto ? <Activity size={18} /> : <Car size={18} />}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {selectedType && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fadeIn">
          <div>
            <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-2">
              2. Modelo
            </label>

            <select
              className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-3 text-sm font-bold uppercase shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              value={selectedModel}
              onChange={(e) => {
                setSelectedModel(e.target.value);
                if (value) onChange('');
              }}
            >
              <option value="">Selecione</option>
              {modelOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
              Modelos com ★ aparecem primeiro por serem os mais usados pela tropa neste aparelho.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-2">
              3. Prefixo / Placa
            </label>

            <select
              className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-3 text-sm font-bold uppercase shadow-sm focus:border-[#ffb703] focus:outline-none focus:ring-2 focus:ring-yellow-100 disabled:bg-gray-100 dark:bg-gray-700"
              value={value}
              disabled={!selectedModel}
              onChange={(e) => {
                const vehicleId = e.target.value;
                const vehicle =
                  filteredVehicles.find((item) => item.id === vehicleId) ||
                  vehicles.find((item) => item.id === vehicleId);

                if (vehicle) registerVehicleUsage(vehicle);
                onChange(vehicleId);
              }}
            >
              <option value="">Selecione</option>
              {vehicleOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
              Busca inteligente ativa por modelo, prefixo e placa.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}