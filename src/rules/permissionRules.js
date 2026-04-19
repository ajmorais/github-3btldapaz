import { DEFAULT_ROLE_PERMISSIONS, ROLES, SCREEN_DEFINITIONS } from '../constants/roles';

export const normalizeRolePermissions = (permissionsMap = {}) => {
  const validScreens = new Set(Object.keys(SCREEN_DEFINITIONS));

  return Object.keys(ROLES).reduce((acc, roleKey) => {
    const roleScreens = Array.isArray(permissionsMap?.[roleKey])
      ? permissionsMap[roleKey]
      : DEFAULT_ROLE_PERMISSIONS[roleKey];

    acc[roleKey] = [...new Set((roleScreens || []).filter((screen) => validScreens.has(screen)))];
    return acc;
  }, {});
};

export const getRolePermissions = (role, permissionsMap = DEFAULT_ROLE_PERMISSIONS) => {
  if (!role) return [];
  const normalized = normalizeRolePermissions(permissionsMap);
  return normalized[role] || [];
};

// CORREÇÃO: o segundo argumento era `screen` (errado), agora é `permissionsMap` (correto)
export const roleHasAccess = (role, screen, permissionsMap = DEFAULT_ROLE_PERMISSIONS) => {
  if (!role || !screen) return false;
  return getRolePermissions(role, permissionsMap).includes(screen);
};

export const getDefaultViewForRole = (role, permissionsMap = DEFAULT_ROLE_PERMISSIONS) => {
  const preferredByRole = {
    administrativo: ['user_eventos', 'user_hist_ocorrencia', 'user_ocorrencia'],
    adm_p4: ['admin_vtr', 'user_check', 'user_hist'],

    // Perfis com permissões de adm_p3 — padrão de tela inicial alinhado
    fiscal_policiamento: ['admin_dash', 'admin_equipes', 'user_check'],
    oficial_p4: ['admin_dash', 'admin_equipes', 'user_check'],
    oficial_p3: ['admin_dash', 'admin_equipes', 'user_check'],

    // Novos perfis
    escrevente: ['admin_dash', 'admin_equipes', 'user_check'], // mesmas preferências de adm_p3
    supervisor: ['admin_dash', 'admin_equipes', 'user_check'], // mesmas preferências de oficial

    oficial: ['admin_dash', 'admin_equipes', 'user_check'],
    oficial_superior: ['admin_dash', 'admin_equipes', 'user_check'],
    dev: ['dev_dash', 'admin_dash', 'user_check'],
    operacional: ['user_eventos', 'user_check', 'user_area_map'],
    armeiro: ['user_eventos', 'user_check'],
  };

  const allowed = getRolePermissions(role, permissionsMap);
  const preferred = preferredByRole[role] || ['user_check'];

  return (
    preferred.find((screen) => allowed.includes(screen)) ||
    allowed[0] ||
    'login'
  );
};