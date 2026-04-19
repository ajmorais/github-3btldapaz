import React from 'react';
import {
  FileSignature, FileText, MapPin, CalendarDays,
  ClipboardList, BarChart2, LayoutDashboard, Activity,
  Car, Users, Calendar, Terminal, LogOut, Briefcase, ShieldAlert, Sun, Moon, FileJson
} from 'lucide-react';
import { ROLES } from '../../constants/roles';
import { roleHasAccess } from '../../rules/permissionRules';
import { LOGO_URL } from '../../constants/appConstants';
import { useTheme } from '../../context/ThemeContext';

export default function Sidebar({ userData, view, setView, logout, rolePermissions, isOpen = true, onToggle, isMobile = false }) {
  const { theme, toggleTheme } = useTheme();
  const role = userData?.role;
  const userWeight = ROLES[role]?.weight || 1;
  const isGestorProdutividade = role === 'administrativo' || userWeight >= 3;
  const isGestorFrota = role === 'adm_p4' || userWeight >= 3;

  const canAccess = (screen) => roleHasAccess(role, screen, rolePermissions);

  const baseItems = [
    canAccess('user_check') ? { id: 'user_check', icon: <FileSignature size={20}/>, label: 'Entrada de Serviço' } : null,
    canAccess('user_hist') ? { id: 'user_hist', icon: <FileText size={20}/>, label: isGestorFrota ? 'Histórico Geral (VTR)' : 'Meu Histórico (VTR)' } : null,
    canAccess('user_area_map') ? { id: 'user_area_map', icon: <MapPin size={20}/>, label: 'Mapa de Áreas' } : null,
    canAccess('user_eventos') ? { id: 'user_eventos', icon: <CalendarDays size={20}/>, label: 'Eventos em Minha Área' } : null
  ].filter(Boolean);

  const produtividadeItems = [
    canAccess('user_ocorrencia') ? { id: 'user_ocorrencia_pdf', icon: <FileJson size={20}/>, label: '📄 Importar ROP (PDF)' } : null,
    canAccess('user_ocorrencia') ? { id: 'user_ocorrencia', icon: <ClipboardList size={20}/>, label: 'Reg. Ocorrência Policial' } : null,
    canAccess('user_hist_ocorrencia') ? { id: 'user_hist_ocorrencia', icon: <BarChart2 size={20}/>, label: isGestorProdutividade ? 'Gestão de Produtividade' : 'Minha Produtividade' } : null,
  ].filter(Boolean);

  const adminDashItems = [
    canAccess('admin_dash') ? { id: 'admin_dash', icon: <LayoutDashboard size={20}/>, label: 'Panorama Gerencial' } : null,
    canAccess('admin_equipes') ? { id: 'admin_equipes', icon: <Activity size={20}/>, label: 'Equipes em Serviço' } : null
  ].filter(Boolean);

  const frotaItems = canAccess('admin_vtr') ? [
    { id: 'admin_vtr', icon: <Car size={20}/>, label: 'Frota (Viaturas)' }
  ] : [];

  const superAdminItems = [
    canAccess('admin_users') ? { id: 'admin_users', icon: <Users size={20}/>, label: 'Efetivo (Usuários)' } : null,
    canAccess('admin_events') ? { id: 'admin_events', icon: <Calendar size={20}/>, label: 'Eventos e Apoios' } : null
  ].filter(Boolean);

  const armeiroItems = [
    canAccess('user_cautela') ? { id: 'user_cautela', icon: <Briefcase size={20}/>, label: 'Solicitar Cautela' } : null,
    canAccess('armeiro_dash') ? { id: 'armeiro_dash', icon: <ShieldAlert size={20}/>, label: 'Painel do Armeiro' } : null,
  ].filter(Boolean);

  const devItems = canAccess('dev_dash') ? [
    { id: 'dev_dash', icon: <Terminal size={20}/>, label: 'Painel do Desenvolvedor' },
  ] : [];

  const getRoleLabel = (r) => ROLES[r]?.label || 'OPERACIONAL';

  return (
    <div className="bg-[#004b23] dark:bg-[#003d1a] text-white flex flex-col shadow-xl h-full">
      <div className="p-6 text-center border-b border-green-700 dark:border-green-800 flex flex-col items-center relative">
        {isMobile && (
          <button
            onClick={onToggle}
            className="absolute top-4 right-4 p-2 hover:bg-green-700 rounded-lg transition md:hidden"
          >
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
        <img src={LOGO_URL} alt="Brasão" className="w-16 h-16 mb-2 object-contain drop-shadow-md" />
        <h2 className="font-bold text-lg">3º BPM - PMCE</h2>
        <p className="text-xs text-green-200 dark:text-green-300">Gestão Operacional</p>
      </div>

      <div className="p-4 border-b border-green-700 dark:border-green-800 bg-green-900 dark:bg-green-800 bg-opacity-50">
        <p className="text-sm dark:text-gray-300">Logado como:</p>
        <p className="font-bold text-[#ffb703]">{userData?.posto} {userData?.name}</p>
        <p className="text-xs font-mono dark:text-gray-400">Mat: {userData?.matricula}</p>
        <p className="text-[10px] uppercase font-bold mt-1 text-green-300 dark:text-green-100 px-2 py-0.5 bg-green-800 dark:bg-green-700 rounded inline-block">{getRoleLabel(userData?.role)}</p>
      </div>

      <nav className="flex-1 py-4">
        {baseItems.length > 0 && (
          <>
            <div className="px-4 text-xs font-bold text-green-400 dark:text-green-300 uppercase mb-2">Serviço Diário</div>
            {baseItems.map(item => (
              <button key={item.id} onClick={() => setView(item.id)} className={`w-full flex items-center space-x-3 px-6 py-2.5 text-left transition text-sm ${view === item.id ? 'bg-[#ffb703] dark:bg-[#fcd34d] text-green-900 dark:text-green-900 font-bold' : 'hover:bg-green-700 dark:hover:bg-green-800'}`}>
                {item.icon} <span>{item.label}</span>
              </button>
            ))}
          </>
        )}

        {produtividadeItems.length > 0 && (
          <>
            <div className="px-4 text-xs font-bold text-green-400 dark:text-green-300 uppercase mt-4 mb-2">Produtividade</div>
            {produtividadeItems.map(item => (
              <button key={item.id} onClick={() => setView(item.id)} className={`w-full flex items-center space-x-3 px-6 py-2.5 text-left transition text-sm ${view === item.id ? 'bg-[#ffb703] dark:bg-[#fcd34d] text-green-900 dark:text-green-900 font-bold' : 'hover:bg-green-700 dark:hover:bg-green-800'}`}>
                {item.icon} <span>{item.label}</span>
              </button>
            ))}
          </>
        )}

        {(adminDashItems.length > 0 || frotaItems.length > 0 || superAdminItems.length > 0) && (
          <>
            <div className="px-4 text-xs font-bold text-green-400 dark:text-green-300 uppercase mt-4 mb-2">Administração</div>
            {adminDashItems.map(item => (
              <button key={item.id} onClick={() => setView(item.id)} className={`w-full flex items-center space-x-3 px-6 py-2.5 text-left transition text-sm ${view === item.id ? 'bg-[#ffb703] dark:bg-[#fcd34d] text-green-900 dark:text-green-900 font-bold' : 'hover:bg-green-700 dark:hover:bg-green-800'}`}>
                {item.icon} <span>{item.label}</span>
              </button>
            ))}
            {frotaItems.map(item => (
              <button key={item.id} onClick={() => setView(item.id)} className={`w-full flex items-center space-x-3 px-6 py-2.5 text-left transition text-sm ${view === item.id ? 'bg-[#ffb703] dark:bg-[#fcd34d] text-green-900 dark:text-green-900 font-bold' : 'hover:bg-green-700 dark:hover:bg-green-800'}`}>
                {item.icon} <span>{item.label}</span>
              </button>
            ))}
            {superAdminItems.map(item => (
              <button key={item.id} onClick={() => setView(item.id)} className={`w-full flex items-center space-x-3 px-6 py-2.5 text-left transition text-sm ${view === item.id ? 'bg-[#ffb703] dark:bg-[#fcd34d] text-green-900 dark:text-green-900 font-bold' : 'hover:bg-green-700 dark:hover:bg-green-800'}`}>
                {item.icon} <span>{item.label}</span>
              </button>
            ))}
          </>
        )}

        {armeiroItems.length > 0 && (
          <>
            <div className="px-4 text-xs font-bold text-green-400 dark:text-green-300 uppercase mt-4 mb-2">Armeiro</div>
            {armeiroItems.map(item => (
              <button key={item.id} onClick={() => setView(item.id)} className={`w-full flex items-center space-x-3 px-6 py-2.5 text-left transition text-sm ${view === item.id ? 'bg-[#ffb703] dark:bg-[#fcd34d] text-green-900 dark:text-green-900 font-bold' : 'hover:bg-green-700 dark:hover:bg-green-800'}`}>
                {item.icon} <span>{item.label}</span>
              </button>
            ))}
          </>
        )}

        {devItems.length > 0 && (
          <>
            <div className="px-4 text-xs font-bold text-green-400 dark:text-green-300 uppercase mt-4 mb-2">Sistema</div>
            {devItems.map(item => (
              <button key={item.id} onClick={() => setView(item.id)} className={`w-full flex items-center space-x-3 px-6 py-2.5 text-left transition text-sm ${view === item.id ? 'bg-[#ffb703] dark:bg-[#fcd34d] text-green-900 dark:text-green-900 font-bold' : 'hover:bg-green-700 dark:hover:bg-green-800'}`}>
                {item.icon} <span>{item.label}</span>
              </button>
            ))}
          </>
        )}
      </nav>

      <button onClick={toggleTheme} className="w-full flex items-center justify-center space-x-2 p-4 bg-green-700 hover:bg-green-800 transition text-white font-semibold dark:bg-green-800 dark:hover:bg-green-900">
        {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
        <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
      </button>

      <button onClick={onToggle} className="hidden md:flex w-full items-center justify-center space-x-2 p-4 bg-green-600 hover:bg-green-700 transition text-white font-semibold dark:bg-green-700 dark:hover:bg-green-800">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          {isOpen ? (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          )}
        </svg>
        <span>{isOpen ? 'Retrair Menu' : 'Expandir Menu'}</span>
      </button>

      <button onClick={logout} className="w-full flex items-center justify-center space-x-2 p-4 bg-red-700 hover:bg-red-800 transition text-white font-semibold dark:bg-red-800 dark:hover:bg-red-900">
        <LogOut size={20} />
        <span>Sair</span>
      </button>
    </div>
  );
}
