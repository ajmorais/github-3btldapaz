const VTR_USAGE_STORAGE_KEY = 'pmce_vtr_selector_usage_v3';
const SESSION_STORAGE_KEY = 'vtr_prod_v2_session';

export const saveSession = (data) => {
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(data));
};

export const getSession = () => {
  try {
    return JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY));
  } catch (error) {
    return null;
  }
};

export const getVehicleUsageMap = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(VTR_USAGE_STORAGE_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    return {};
  }
};

export const setVehicleUsageMap = (usageMap) => {
  localStorage.setItem(VTR_USAGE_STORAGE_KEY, JSON.stringify(usageMap));
};

const getVehicleTypeLabel = (tipo = 'CARRO') =>
  String(tipo || 'CARRO').toUpperCase() === 'MOTO' ? 'MOTO' : 'CARRO';

export const registerVehicleUsage = (vehicle = {}) => {
  if (!vehicle?.id) return;

  try {
    const usage = getVehicleUsageMap();

    const currentModelKey = `${getVehicleTypeLabel(vehicle.tipoVeiculo)}::${(vehicle.modelo || 'SEM MODELO').toUpperCase()}`;
    const currentVehicleKey = `VTR::${vehicle.id}`;

    usage[currentModelKey] = (Number(usage[currentModelKey]) || 0) + 1;
    usage[currentVehicleKey] = (Number(usage[currentVehicleKey]) || 0) + 1;

    setVehicleUsageMap(usage);
  } catch (error) {}
};

export const getVehicleUsageScore = (vehicle = {}) => {
  const usage = getVehicleUsageMap();
  const modelKey = `${getVehicleTypeLabel(vehicle.tipoVeiculo)}::${(vehicle.modelo || 'SEM MODELO').toUpperCase()}`;
  const vehicleKey = `VTR::${vehicle.id}`;

  return {
    model: Number(usage[modelKey]) || 0,
    vehicle: Number(usage[vehicleKey]) || 0,
  };
};