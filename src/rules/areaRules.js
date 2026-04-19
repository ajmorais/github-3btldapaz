import { AREAS_POR_OPM } from '../constants/areas';

export const getAreaOptionsByOpm = (opm) => {
  return (AREAS_POR_OPM[opm] || []).map((entry) => {
    const [areaBruta, bairrosBrutos = ''] = entry.split(':');
    return {
      label: (areaBruta || '').trim(),
      bairros: bairrosBrutos.split(',').map((b) => b.trim()).filter(Boolean),
    };
  });
};

export const getAreaOptionByLabel = (opm, areaSelecionada) => {
  return getAreaOptionsByOpm(opm).find((area) => area.label === areaSelecionada) || null;
};

export const buildAreaAtuacao = (
  opm,
  areaSelecionada,
  bairrosSelecionados = [],
  areaDigitada = ''
) => {
  if (!AREAS_POR_OPM[opm]) return (areaDigitada || '').trim();
  if (!areaSelecionada || areaSelecionada === 'OUTRA') return (areaDigitada || '').trim();

  const areaObj = getAreaOptionByLabel(opm, areaSelecionada);
  if (!areaObj) return '';

  const bairrosFinal = (bairrosSelecionados || []).filter(Boolean);

  // CORREÇÃO: Extrair apenas "ÁREA XX" do texto completo (ex: "ÁREA 05(CENTRO, DERBY, PEDRINHAS)" → "ÁREA 05")
  const areaSimplificada = areaSelecionada.split('(')[0].trim();

  return bairrosFinal.length > 0
    ? `${areaSimplificada} - ${bairrosFinal.join(', ')}`
    : areaSimplificada;
};