/**
 * PDF Ocorrência Extractor - Usa Claude Vision API
 * Extrai dados estruturados de ROP (Relatório de Ocorrência Policial) em PDF
 */

export async function extractOcorrenciaFromPDF(pdfBase64, apiKey) {
  try {
    if (!apiKey) {
      throw new Error('API Key da Claude não configurada. Adicione REACT_APP_CLAUDE_API_KEY no .env');
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-opus-4-1',
        max_tokens: 4096,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'document',
                source: {
                  type: 'base64',
                  media_type: 'application/pdf',
                  data: pdfBase64
                }
              },
              {
                type: 'text',
                text: `Você é um especialista em leitura de documentos de Ocorrência Policial (ROP).

Extraia as informações do documento PDF em FORMATO JSON VÁLIDO. Retorne APENAS o JSON, sem markdown ou explicações.

Estrutura esperada:
{
  "metadados": {
    "ropNumero": "string - Nº do ROP",
    "ropAno": "number - Ano do ROP",
    "ciopsNumero": "string - Nº CIOPS",
    "procPcNumero": "string - Nº PROC. PC",
    "inqueritoNumero": "string - Nº INQUÉRITO"
  },
  "dadosGerais": {
    "dataOcorrencia": "YYYY-MM-DD",
    "horaInicial": "HH:MM:SS",
    "horaFinal": "HH:MM:SS",
    "turno": "MANHÃ|TARDE|NOITE",
    "municipio": "string",
    "local": "string - endereço completo",
    "latitude": "number ou null",
    "longitude": "number ou null",
    "area": "URBANA|RURAL",
    "natureza": "string - natureza da ocorrência"
  },
  "pessoal": {
    "supervisor": "string - nome e matricula",
    "escrevente": "string - nome e matricula",
    "delegado": "string - nome",
    "responsavelPEFOCE": "string ou null"
  },
  "composicao": {
    "servico": "ORDINÁRIO|EXTRAORDINÁRIO",
    "tipoPoliciamento": "MOTOPATRULHAMENTO|POLICIAMENTO A PÉ|POLICIAMENTO MOTORIZADO|POSTO FIXO",
    "prefixoVtr": "string ou null",
    "opm": "string",
    "comandante": {
      "nome": "string",
      "matricula": "string",
      "posto": "string"
    },
    "motorista": {
      "nome": "string",
      "matricula": "string",
      "posto": "string"
    },
    "patrulheiros": [
      {
        "nome": "string",
        "matricula": "string",
        "posto": "string",
        "funcao": "string"
      }
    ]
  },
  "vitima": {
    "nomeCompleto": "string",
    "dataNascimento": "YYYY-MM-DD ou null",
    "mae": "string ou null",
    "pai": "string ou null",
    "endereco": "string ou null",
    "alcunha": "string ou null"
  },
  "suspeito": {
    "nomeCompleto": "string",
    "dataNascimento": "YYYY-MM-DD ou null",
    "mae": "string ou null",
    "pai": "string ou null",
    "endereco": "string ou null",
    "alcunha": "string ou null",
    "houdePrisao": "SIM|NÃO",
    "antecedentes": "SEM ANTECEDENTES|COM ANTECEDENTES"
  },
  "ocorrencia": {
    "narrativa": "string - relato completo da ocorrência",
    "materialApresentado": "string ou null",
    "valores": "string ou null",
    "veiculos": "string ou null",
    "armas": "string ou null",
    "procedimento": "string ou null",
    "capitulacao": "string ou null"
  }
}

INSTRUÇÕES IMPORTANTES:
- Extraia EXATAMENTE como aparecem no documento
- Datas devem estar em formato YYYY-MM-DD
- Horas em HH:MM:SS (24h)
- Turno: identifique pela hora ou campo "TURNO" do documento
- Se um campo não existir ou não conseguir extrair, use null
- Coordenadas: extraia como números decimais, removendo pontos de milhar
- Nomes de pessoas: mantenha MAIÚSCULAS conforme documento
- Matrículas: mantenha o formato original (ex: 300.530.7-9 ou 300530.7-9)
- Retorne JSON VÁLIDO, sem caracteres de escape extras
- Se houver múltiplos suspeitos/vítimas, extraia apenas o principal/primeiro mencionado`
              }
            ]
          }
        ]
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Erro Claude API: ${error.error?.message || response.statusText}`);
    }

    const data = await response.json();
    const content = data.content[0];

    if (content.type !== 'text') {
      throw new Error('Resposta inesperada da API Claude');
    }

    // Parse da resposta JSON
    try {
      const jsonText = content.text;
      const extractedData = JSON.parse(jsonText);
      return { success: true, data: extractedData };
    } catch (parseError) {
      throw new Error(`Erro ao processar resposta JSON: ${parseError.message}`);
    }
  } catch (error) {
    console.error('Erro na extração do PDF:', error);
    return {
      success: false,
      error: error.message || 'Erro desconhecido ao processar PDF'
    };
  }
}

/**
 * Converte dados extraídos para formato compatível com OcorrenciaForm
 */
export function mapExtractedDataToForm(extractedData) {
  const d = extractedData;

  return {
    // Metadados (campos adicionais)
    ropNumero: d.metadados?.ropNumero || '',
    ropAno: d.metadados?.ropAno || '',
    ciopsNumero: d.metadados?.ciopsNumero || '',
    procPcNumero: d.metadados?.procPcNumero || '',
    inqueritoNumero: d.metadados?.inqueritoNumero || '',

    // Dados gerais
    dataOcorrencia: d.dadosGerais?.dataOcorrencia || '',
    horaInicial: d.dadosGerais?.horaInicial ? d.dadosGerais.horaInicial.substring(0, 5) : '', // HH:MM
    horaFinal: d.dadosGerais?.horaFinal ? d.dadosGerais.horaFinal.substring(0, 5) : '',
    turno: d.dadosGerais?.turno || '',
    municipio: d.dadosGerais?.municipio || '',
    local: d.dadosGerais?.local || '',
    coordenadas: d.dadosGerais?.latitude && d.dadosGerais?.longitude
      ? `${d.dadosGerais.latitude}, ${d.dadosGerais.longitude}`
      : '',
    natureza: d.dadosGerais?.natureza || '',

    // Pessoal
    supervisor: d.pessoal?.supervisor || '',
    delegado: d.pessoal?.delegado || '',
    escrivao: d.pessoal?.escrevente || '',

    // Composição
    tipoPoliciamento: d.composicao?.tipoPoliciamento || '',
    opm: d.composicao?.opm || '',
    prefixo: d.composicao?.prefixoVtr || '',
    servico: d.composicao?.servico || '',

    // Narrativa
    narrativa: d.ocorrencia?.narrativa || '',
    materialApresentado: d.ocorrencia?.materialApresentado || '',
    valores: d.ocorrencia?.valores || '',
    veiculos: d.ocorrencia?.veiculos || '',
    armas: d.ocorrencia?.armas || '',
    procedimento: d.ocorrencia?.procedimento || '',
    capitulacao: d.ocorrencia?.capitulacao || ''
  };
}

/**
 * Valida se as coordenadas extraídas são válidas
 */
export function isValidCoordinates(latitude, longitude) {
  if (latitude === null || latitude === undefined || longitude === null || longitude === undefined) {
    return false;
  }
  const lat = Number(latitude);
  const lng = Number(longitude);
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}
