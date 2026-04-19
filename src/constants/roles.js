export const ROLES = {
  operacional:         { label: 'OPERACIONAL',            weight: 1 },
  armeiro:             { label: 'ARMEIRO',                weight: 1 },
  administrativo:      { label: 'ADM P3',                 weight: 2 },
  adm_p4:              { label: 'ADM P4',                 weight: 2 },
  escrevente:          { label: 'ESCREVENTE',             weight: 2 }, // novo — mesmas permissões de adm p3
  fiscal_policiamento: { label: 'FISCAL DE POLICIAMENTO', weight: 3 },
  oficial_p4:          { label: 'OFICIAL P4',             weight: 3 },
  oficial_p3:          { label: 'OFICIAL P3',             weight: 3 },
  oficial:             { label: 'OFICIAL',                weight: 3 },
  supervisor:          { label: 'SUPERVISOR',             weight: 3 }, // novo — mesmas permissões de oficial
  oficial_superior:    { label: 'OFICIAL SUPERIOR',       weight: 4 },
  dev:                 { label: 'DESENVOLVEDOR',          weight: 5 },
};

export const SCREEN_DEFINITIONS = {
  user_check:          { label: 'Entrada de Serviço',              section: 'Serviço Diário'  },
  user_hist:           { label: 'Histórico (VTR)',                  section: 'Serviço Diário'  },
  user_area_map:       { label: 'Mapa de Áreas',                   section: 'Serviço Diário'  },
  user_eventos:        { label: 'Eventos em Minha Área',           section: 'Serviço Diário'  },
  user_ocorrencia:     { label: 'Registro de Ocorrência Policial', section: 'Produtividade'   },
  user_ocorrencia_pdf: { label: 'Importar ROP em PDF',             section: 'Produtividade'   },
  user_hist_ocorrencia:{ label: 'Histórico de Produtividade',      section: 'Produtividade'   },
  user_cautela:        { label: 'Solicitar Cautela de Material',   section: 'Armeiro'         },
  armeiro_dash:        { label: 'Painel do Armeiro',               section: 'Armeiro'         },
  admin_dash:          { label: 'Panorama Gerencial',              section: 'Administração'   },
  admin_equipes:       { label: 'Equipes em Serviço',              section: 'Administração'   },
  admin_vtr:           { label: 'Frota (Viaturas)',                section: 'Administração'   },
  admin_users:         { label: 'Efetivo (Usuários)',              section: 'Administração'   },
  admin_events:        { label: 'Eventos e Apoios',                section: 'Administração'   },
  dev_dash:            { label: 'Painel do Desenvolvedor',         section: 'Sistema'         },
};

// Permissões base reutilizadas para evitar repetição e facilitar manutenção
const ADM_P3_PERMISSIONS = [
  'user_ocorrencia',  
  'user_hist_ocorrencia',
  'user_area_map',
  'user_eventos',
];

const ESCREVENTE_FISCAL_PERMISSIONS = [
  'user_ocorrencia',
  'user_ocorrencia_pdf',
  'user_hist_ocorrencia',
  'user_area_map',
  'user_eventos',
  'user_cautela',
  'user_hist',
];

const OFICIAL_PERMISSIONS = [
  'user_check',
  'user_hist',
  'user_area_map',
  'user_ocorrencia',
  'user_ocorrencia_pdf',
  'user_hist_ocorrencia',
  'admin_dash',
  'admin_equipes',
  'admin_vtr',
  'admin_users',
  'admin_events',
  'user_eventos',
  'user_cautela',
  'armeiro_dash',
];

export const DEFAULT_ROLE_PERMISSIONS = {
  operacional:         ['user_check', 'user_area_map', 'user_eventos', 'user_cautela'],
  armeiro:             ['user_check', 'user_area_map', 'user_eventos', 'user_cautela', 'armeiro_dash'],
  administrativo:      [...ADM_P3_PERMISSIONS],
  adm_p4:              ['user_check', 'user_hist', 'user_area_map', 'admin_vtr', 'user_eventos'],
  escrevente:          [...ESCREVENTE_FISCAL_PERMISSIONS],        // MESMOS ACESSOS QUE FISCAL
  fiscal_policiamento: [...ESCREVENTE_FISCAL_PERMISSIONS],        // MESMOS ACESSOS QUE ESCREVENTE
  oficial_p4:          [...ADM_P3_PERMISSIONS],        // reduzido para adm p3 conforme solicitado
  oficial_p3:          [...ADM_P3_PERMISSIONS],        // reduzido para adm p3 conforme solicitado
  oficial:             [...OFICIAL_PERMISSIONS],
  supervisor:          [...OFICIAL_PERMISSIONS],       // igual a oficial
  oficial_superior:    [...OFICIAL_PERMISSIONS],
  dev: [
    ...OFICIAL_PERMISSIONS,
    'dev_dash',
  ],
};