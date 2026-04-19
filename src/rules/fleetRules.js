export const getVehicleTypeLabel = (tipo = 'CARRO') =>
  String(tipo || 'CARRO').toUpperCase() === 'MOTO' ? 'MOTO' : 'CARRO';

export const buildFleetSelectionEntries = (vehicles = []) => {
  const typeOrder = ['CARRO', 'MOTO'];

  const sortedVehicles = [...vehicles].sort((a, b) => {
    const typeA = (a.tipoVeiculo || 'CARRO').toUpperCase();
    const typeB = (b.tipoVeiculo || 'CARRO').toUpperCase();

    const typeIndexA = typeOrder.includes(typeA) ? typeOrder.indexOf(typeA) : typeOrder.length;
    const typeIndexB = typeOrder.includes(typeB) ? typeOrder.indexOf(typeB) : typeOrder.length;

    if (typeIndexA !== typeIndexB) return typeIndexA - typeIndexB;

    const modeloA = (a.modelo || '').toUpperCase();
    const modeloB = (b.modelo || '').toUpperCase();
    if (modeloA !== modeloB) return modeloA.localeCompare(modeloB, 'pt-BR');

    const prefixoA = (a.prefixo || '').toUpperCase();
    const prefixoB = (b.prefixo || '').toUpperCase();
    if (prefixoA !== prefixoB) return prefixoA.localeCompare(prefixoB, 'pt-BR');

    return ((a.placa || '').toUpperCase()).localeCompare((b.placa || '').toUpperCase(), 'pt-BR');
  });

  const grouped = sortedVehicles.reduce((acc, vehicle) => {
    const tipo = (vehicle.tipoVeiculo || 'CARRO').toUpperCase();
    const modelo = (vehicle.modelo || 'SEM MODELO').toUpperCase();
    acc[tipo] = acc[tipo] || {};
    acc[tipo][modelo] = acc[tipo][modelo] || [];
    acc[tipo][modelo].push(vehicle);
    return acc;
  }, {});

  const entries = [];

  Object.keys(grouped)
    .sort((a, b) => {
      const ia = typeOrder.includes(a) ? typeOrder.indexOf(a) : typeOrder.length;
      const ib = typeOrder.includes(b) ? typeOrder.indexOf(b) : typeOrder.length;
      return ia - ib || a.localeCompare(b, 'pt-BR');
    })
    .forEach((tipo) => {
      entries.push({ kind: 'type', key: `type-${tipo}`, label: `──────── ${tipo} ────────` });

      Object.keys(grouped[tipo])
        .sort((a, b) => a.localeCompare(b, 'pt-BR'))
        .forEach((modelo) => {
          entries.push({ kind: 'model', key: `model-${tipo}-${modelo}`, label: `• ${modelo}` });

          grouped[tipo][modelo].forEach((vehicle) => {
            entries.push({
              kind: 'vehicle',
              key: vehicle.id,
              value: vehicle.id,
              label: `${vehicle.prefixo || 'S/PREFIXO'} - ${vehicle.placa || 'S/ PLACA'}`
            });
          });
        });
    });

  return entries;
};

export const buildFleetCardTree = (vehicles = []) => {
  const grouped = [...vehicles]
    .sort((a, b) => {
      const tipoA = getVehicleTypeLabel(a.tipoVeiculo);
      const tipoB = getVehicleTypeLabel(b.tipoVeiculo);
      if (tipoA !== tipoB) return tipoA.localeCompare(tipoB, 'pt-BR');

      const modeloA = (a.modelo || 'SEM MODELO').toUpperCase();
      const modeloB = (b.modelo || 'SEM MODELO').toUpperCase();
      if (modeloA !== modeloB) return modeloA.localeCompare(modeloB, 'pt-BR');

      const prefixoA = (a.prefixo || '').toUpperCase();
      const prefixoB = (b.prefixo || '').toUpperCase();
      if (prefixoA !== prefixoB) return prefixoA.localeCompare(prefixoB, 'pt-BR');

      return (a.placa || '').toUpperCase().localeCompare((b.placa || '').toUpperCase(), 'pt-BR');
    })
    .reduce((acc, vehicle) => {
      const tipo = getVehicleTypeLabel(vehicle.tipoVeiculo);
      const modelo = (vehicle.modelo || 'SEM MODELO').toUpperCase();

      acc[tipo] = acc[tipo] || {};
      acc[tipo][modelo] = acc[tipo][modelo] || [];
      acc[tipo][modelo].push(vehicle);

      return acc;
    }, {});

  return ['CARRO', 'MOTO']
    .filter((tipo) => grouped[tipo])
    .map((tipo) => ({
      tipo,
      modelos: Object.keys(grouped[tipo])
        .sort((a, b) => a.localeCompare(b, 'pt-BR'))
        .map((modelo) => ({
          modelo,
          vehicles: grouped[tipo][modelo]
        }))
    }));
};