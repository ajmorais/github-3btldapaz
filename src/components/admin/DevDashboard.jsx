import React, { useState, useEffect } from 'react';
import { Terminal, Trash2, KeyRound } from 'lucide-react';
import { ROLES, SCREEN_DEFINITIONS, DEFAULT_ROLE_PERMISSIONS } from '../../constants/roles';
import { normalizeRolePermissions } from '../../rules/permissionRules';

export default function DevDashboard({ logs, onClearLogs, rolePermissions, onSaveRolePermissions, currentUser }) {
  const [activeTab, setActiveTab] = useState('logs');
  const [selectedRole, setSelectedRole] = useState('operacional');
  const [editablePermissions, setEditablePermissions] = useState(normalizeRolePermissions(rolePermissions));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setEditablePermissions(normalizeRolePermissions(rolePermissions));
  }, [rolePermissions]);

  useEffect(() => {
    if (!ROLES[selectedRole]) setSelectedRole('operacional');
  }, [selectedRole]);

  const togglePermission = (roleKey, screenKey) => {
    setEditablePermissions(prev => {
      const current = Array.isArray(prev?.[roleKey]) ? prev[roleKey] : [];
      const hasAccess = current.includes(screenKey);
      const nextScreens = hasAccess ? current.filter(item => item !== screenKey) : [...current, screenKey];
      return { ...prev, [roleKey]: [...new Set(nextScreens)] };
    });
  };

  const restoreDefaults = () => {
    setEditablePermissions(normalizeRolePermissions(DEFAULT_ROLE_PERMISSIONS));
  };

  const handleSavePermissions = async () => {
    setSaving(true);
    const success = await onSaveRolePermissions(normalizeRolePermissions(editablePermissions), currentUser);
    if (success) setActiveTab('permissions');
    setSaving(false);
  };

  const sections = [...new Set(Object.values(SCREEN_DEFINITIONS).map(item => item.section))];
  const roleEntries = Object.entries(ROLES);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 flex items-center"><Terminal className="mr-2"/> Painel do Desenvolvedor</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Monitoramento do sistema e gestão central de permissões por perfil.</p>
        </div>
        <div className="flex bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden w-full md:w-auto">
          <button onClick={() => setActiveTab('logs')} className={`px-4 py-2 text-sm font-bold transition ${activeTab === 'logs' ? 'bg-[#004b23] text-white' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}>
            Logs de Sessão
          </button>
          <button onClick={() => setActiveTab('permissions')} className={`px-4 py-2 text-sm font-bold transition border-l border-gray-200 dark:border-gray-700 ${activeTab === 'permissions' ? 'bg-[#ffb703] text-[#004b23]' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}>
            Permissões por Perfil
          </button>
        </div>
      </div>

      {activeTab === 'logs' && (
        <>
          <div className="flex justify-end">
            <button onClick={() => { if (window.confirm('Tem a certeza que deseja limpar todo o histórico de logs?')) onClearLogs() }} className="bg-red-600 dark:bg-red-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-red-700 dark:hover:bg-red-600 shadow-sm font-bold text-sm">
              <Trash2 size={16} /> <span>Limpar Logs</span>
            </button>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden border border-gray-200 dark:border-gray-700">
            <div className="p-4 bg-gray-900 dark:bg-gray-950 text-green-400 font-mono text-sm border-b border-gray-800 flex items-center">
              <Terminal size={16} className="mr-2"/> firebase_cloud_access.log
            </div>
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <table className="w-full text-left text-sm font-mono">
                <thead className="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-xs uppercase sticky top-0 shadow-sm">
                  <tr>
                    <th className="p-3">Data/Hora</th>
                    <th className="p-3">Matrícula</th>
                    <th className="p-3">Utilizador</th>
                    <th className="p-3">Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.length === 0 && <tr><td colSpan="4" className="p-8 text-center text-gray-500 dark:text-gray-400 font-sans">Nenhum registo de sessão encontrado.</td></tr>}
                  {logs.map(l => (
                    <tr key={l.id} className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="p-3 text-gray-500 dark:text-gray-400">{new Date(l.timestamp).toLocaleString()}</td>
                      <td className="p-3 font-bold text-gray-700 dark:text-gray-300">{l.matricula}</td>
                      <td className="p-3 dark:text-gray-300">{l.name}</td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded font-bold text-xs ${l.action === 'LOGIN' ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' : 'bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200'}`}>
                          {l.action}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === 'permissions' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-[#004b23] dark:text-green-400 flex items-center"><KeyRound size={18} className="mr-2"/> Gerenciador de Permissões</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Selecione o perfil, marque ou desmarque os acessos e depois salve. As mudanças passam a valer imediatamente após salvar.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={restoreDefaults} className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-bold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">
                Restaurar padrão
              </button>
              <button type="button" onClick={handleSavePermissions} disabled={saving} className="px-4 py-2 rounded-lg bg-[#004b23] text-white text-sm font-bold hover:bg-green-800 disabled:opacity-50">
                {saving ? 'SALVANDO...' : 'Salvar permissões'}
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4">
            <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-3">Perfis do sistema</p>
            <div className="flex flex-wrap gap-2">
              {roleEntries.map(([roleKey, roleInfo]) => (
                <button
                  key={roleKey}
                  type="button"
                  onClick={() => setSelectedRole(roleKey)}
                  className={`px-3 py-2 rounded-lg border text-sm font-bold transition ${selectedRole === roleKey ? 'bg-[#ffb703] text-[#004b23] border-[#ffb703]' : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                >
                  {roleInfo.label}
                </button>
              ))}
            </div>
          </div>

          {roleEntries.filter(([roleKey]) => roleKey === selectedRole).map(([roleKey, roleInfo]) => (
            <div key={roleKey} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                <div>
                  <h4 className="font-bold text-gray-800 dark:text-gray-100">{roleInfo.label}</h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Perfil técnico: <span className="font-mono">{roleKey}</span></p>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Acessos liberados: <span className="font-bold text-[#004b23] dark:text-green-400">{(editablePermissions[roleKey] || []).length}</span>
                </div>
              </div>
              <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
                {sections.map(section => {
                  const screensInSection = Object.entries(SCREEN_DEFINITIONS).filter(([, config]) => config.section === section);
                  return (
                    <div key={`${roleKey}-${section}`} className="border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                      <p className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">{section}</p>
                      <div className="space-y-3">
                        {screensInSection.map(([screenKey, screenConfig]) => {
                          const checked = (editablePermissions[roleKey] || []).includes(screenKey);
                          return (
                            <button
                              key={`${roleKey}-${screenKey}`}
                              type="button"
                              onClick={() => togglePermission(roleKey, screenKey)}
                              className={`w-full text-left flex items-start gap-3 rounded-lg border p-3 transition ${checked ? 'border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900' : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                            >
                              <input type="checkbox" className="mt-1 h-4 w-4 accent-[#004b23] pointer-events-none" checked={checked} readOnly onChange={() => {}} />
                              <div>
                                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{screenConfig.label}</p>
                                <p className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">{screenKey}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
