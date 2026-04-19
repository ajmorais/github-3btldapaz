export const sanitizeNumericInput = (value = '') =>
  String(value || '').replace(/\D/g, '');

export const getNumericValue = (value, fallback = 0) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
};

export const isBulkMaterial = (material = {}) => {
  return (
    material?.categoria === 'Munição' ||
    getNumericValue(material?.quantidadeTotal ?? material?.quantidade, 1) > 1 ||
    material?.controleQuantidade === true
  );
};

export const getMaterialAvailableQuantity = (material = {}) => {
  if (!material) return 0;

  if (isBulkMaterial(material)) {
    return Math.max(
      0,
      getNumericValue(
        material.quantidadeDisponivel ?? material.quantidadeTotal ?? material.quantidade,
        0
      )
    );
  }

  return material.status === 'Disponível' ? 1 : 0;
};

export const buildMaterialDisplayName = (material = {}, quantidade = null) => {
  const base = `${material.categoria || 'Material'}: ${material.tipo || ''} ${material.marca || ''} ${material.modelo || ''}`
    .replace(/\s+/g, ' ')
    .trim();

  const serialInfo = material.numeroSerie
    ? `NS: ${material.numeroSerie}`
    : material.lote
      ? `Lote: ${material.lote}`
      : '';

  const qtyInfo = quantidade ? `Qtd: ${quantidade}` : '';

  return [base, serialInfo, qtyInfo].filter(Boolean).join(' - ');
};

export const getMaterialStatusLabel = (material = {}) => {
  if (isBulkMaterial(material)) {
    const disponivel = getMaterialAvailableQuantity(material);
    if (material.status === 'Baixado') return 'Baixado';
    if (material.status === 'Manutenção') return 'Manutenção';
    return disponivel > 0 ? 'Disponível' : 'Sem saldo';
  }

  return material.status || 'Disponível';
};