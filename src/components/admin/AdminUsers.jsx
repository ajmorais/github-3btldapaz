import React, { useState, useMemo } from 'react';
import { Search, Info, Edit, KeyRound, Shield, UserMinus, Users, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import { ROLES } from '../../constants/roles';
import { POSTOS_GRADUACOES } from '../../constants/serviceConstants';
import { normalizeLookupText } from '../../utils/stringUtils';

export default function AdminUsers({ usersDb, onUpdateRole, onUpdateStatus, onUpdateUserDetails, onDeleteUser, onGeneratePassword, currentUser, isDev }) {
  const [editingUser, setEditingUser] = useState(null);
  const [tempPassData, setTempPassData] = useState(null);
  const [confirmPasswordUser, setConfirmPasswordUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [roleFilter, setRoleFilter] = useState('Todos');

  const currentUserWeight = ROLES[currentUser?.role]?.weight || 0;

  const allAccessibleUsers = (usersDb || []).filter(u => {
    const userWeight = ROLES[u.role]?.weight || 0;
    return isDev || currentUserWeight >= userWeight;
  });

  const statusCounts = useMemo(() => ({
    total: allAccessibleUsers.length,
    ativo: allAccessibleUsers.filter(u => u.status === 'Ativo').length,
    pendente: allAccessibleUsers.filter(u => u.status === 'Pendente').length,
    inativo: allAccessibleUsers.filter(u => u.status === 'Inativo').length,
  }), [allAccessibleUsers]);

  const visibleUsers = useMemo(() => {
    return allAccessibleUsers.filter(u => {
      if (statusFilter !== 'Todos' && u.status !== statusFilter) return false;
      if (roleFilter !== 'Todos' && u.role !== roleFilter) return false;
      if (!searchTerm.trim()) return true;
      const termo = normalizeLookupText(searchTerm);
      const alvo = normalizeLookupText([
        u.matricula, u.posto, u.name, u.nomeCompleto, u.email, u.telefone, ROLES[u.role]?.label
      ].filter(Boolean).join(' '));
      return alvo.includes(termo);
    });
  }, [allAccessibleUsers, statusFilter, roleFilter, searchTerm]);

  // Abre modal de confirmação ANTES de gerar a senha
  const handleOpenPasswordConfirm = (u) => {
    setConfirmPasswordUser(u);
  };

  // Gera a senha após confirmação
  const handleGeneratePass = async (u) => {
    const pass = await onGeneratePassword(u.matricula);
    if (pass) {
      setTempPassData({ user: u, pass });
      setConfirmPasswordUser(null);
    }
  };

  const submitEdit = async (e) => {
    e.preventDefault();
    await onUpdateUserDetails(editingUser.matricula, {
      posto: editingUser.posto,
      nomeCompleto: editingUser.nomeCompleto.toUpperCase(),
      name: editingUser.name.toUpperCase(),
      email: editingUser.email.toLowerCase(),
      telefone: editingUser.telefone
    });
    setEditingUser(null);
  };

  return (
    <div className="space-y-6 relative">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4">Efetivo (Gestão de Usuários)</h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border-l-4 border-blue-500 p-4 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase font-bold text-gray-500 dark:text-gray-400">Total de PM</p>
                <p className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">{statusCounts.total}</p>
              </div>
              <Users size={32} className="text-blue-300 dark:text-blue-600" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border-l-4 border-green-500 p-4 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase font-bold text-gray-500 dark:text-gray-400">Ativos</p>
                <p className="text-2xl font-black text-green-600 dark:text-green-400 mt-1">{statusCounts.ativo}</p>
              </div>
              <CheckCircle size={32} className="text-green-300 dark:text-green-600" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border-l-4 border-yellow-500 p-4 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase font-bold text-gray-500 dark:text-gray-400">Pendentes</p>
                <p className="text-2xl font-black text-yellow-600 dark:text-yellow-400 mt-1">{statusCounts.pendente}</p>
              </div>
              <Clock size={32} className="text-yellow-300 dark:text-yellow-600" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border-l-4 border-red-500 p-4 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase font-bold text-gray-500 dark:text-gray-400">Inativos</p>
                <p className="text-2xl font-black text-red-600 dark:text-red-400 mt-1">{statusCounts.inativo}</p>
              </div>
              <AlertCircle size={32} className="text-red-300 dark:text-red-600" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow overflow-hidden border border-gray-200 dark:border-gray-700">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-2">Filtrar por Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              >
                <option value="Todos">Todos os Status</option>
                <option value="Ativo">✓ Ativos</option>
                <option value="Pendente">⏳ Pendentes de Ativação</option>
                <option value="Inativo">✗ Inativos</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-2">Filtrar por Perfil</label>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              >
                <option value="Todos">Todos os Perfis</option>
                {['operacional', 'armeiro', 'administrativo', 'adm_p4', 'escrevente', 'fiscal_policiamento', 'oficial', 'oficial_p4', 'oficial_p3', 'supervisor', 'oficial_superior', 'dev'].map(role => (
                  currentUserWeight >= (ROLES[role]?.weight || 0) && (
                    <option key={role} value={role}>{ROLES[role]?.label}</option>
                  )
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-2">Buscar por Nome/Matrícula</label>
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Matrícula, nome, e-mail..."
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-blue-50 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-sm flex items-center border-b border-blue-100 dark:border-blue-800">
          <Info size={20} className="mr-2 min-w-max"/>
          Sua hierarquia permite gerir apenas Usuários de nível inferior ao seu. Resultados: <b className="ml-1">{visibleUsers.length} de {statusCounts.total}</b>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[800px]">
            <thead className="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-xs uppercase">
              <tr>
                <th className="p-4">Matrícula</th>
                <th className="p-4">PM</th>
                <th className="p-4">Status</th>
                <th className="p-4">Perfil (Nível)</th>
                <th className="p-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {visibleUsers.length === 0 && (
                <tr><td colSpan={5} className="p-6 text-center text-sm text-gray-500 dark:text-gray-400">Nenhum usuário encontrado para o filtro informado.</td></tr>
              )}
              {visibleUsers.map(u => {
                const isMe = currentUser && u.matricula === currentUser.matricula;
                const userWeight = ROLES[u.role]?.weight || 0;
                const canEdit = isDev || isMe || (currentUserWeight > userWeight);

                return (
                  <tr key={u.matricula} className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="p-4 text-gray-600 dark:text-gray-400 font-mono">{u.matricula}</td>
                    <td className="p-4">
                      <p className="font-bold dark:text-gray-100">{u.posto} {u.name}</p>
                      <p className="text-xs text-gray-400 dark:text-gray-500">{u.nomeCompleto}</p>
                      <p className="text-xs text-gray-400 dark:text-gray-500">{u.telefone}</p>
                    </td>
                    <td className="p-4">
                      {isMe || !canEdit ? (
                        <span className={`px-2 py-1 rounded text-xs font-bold ${u.status === 'Ativo' ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'}`}>
                          {u.status === 'Ativo' ? 'ATIVO' : u.status.toUpperCase()}
                        </span>
                      ) : (
                        <select
                          value={u.status || 'Pendente'}
                          onChange={(e) => onUpdateStatus(u.matricula, e.target.value)}
                          className={`p-1 rounded text-xs font-bold border outline-none cursor-pointer ${u.status === 'Ativo' ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 border-green-300 dark:border-green-700' : u.status === 'Inativo' ? 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 border-red-300 dark:border-red-700' : 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 border-yellow-300 dark:border-yellow-700'}`}
                        >
                          <option value="Ativo">ATIVO</option>
                          <option value="Pendente">PENDENTE</option>
                          <option value="Inativo">INATIVO</option>
                        </select>
                      )}
                    </td>
                    <td className="p-4">
                      {isMe || !canEdit ? (
                        <span className={`px-2 py-1 rounded text-xs font-bold ${isMe ? 'bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 border border-purple-200 dark:border-purple-700' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600'}`}>
                          {isMe ? `${ROLES[u.role]?.label} (Você)` : ROLES[u.role]?.label}
                        </span>
                      ) : (
                        <select
                          value={u.role}
                          onChange={(e) => onUpdateRole(u.matricula, e.target.value)}
                          className="p-1 rounded text-xs font-bold border outline-none cursor-pointer bg-blue-50 dark:bg-blue-900 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-700"
                        >
                          <option value="operacional">OPERACIONAL</option>
                          {currentUserWeight >= 1 && <option value="armeiro">ARMEIRO</option>}
                          {currentUserWeight >= 2 && <option value="administrativo">ADM P3</option>}
                          {currentUserWeight >= 2 && <option value="adm_p4">ADM P4</option>}
                          {currentUserWeight >= 2 && <option value="escrevente">ESCREVENTE</option>}
                          {currentUserWeight >= 3 && <option value="fiscal_policiamento">FISCAL DE POLICIAMENTO</option>}
                          {currentUserWeight >= 3 && <option value="oficial">OFICIAL</option>}
                          {currentUserWeight >= 3 && <option value="oficial_p4">OFICIAL P4</option>}
                          {currentUserWeight >= 3 && <option value="oficial_p3">OFICIAL P3</option>}
                          {currentUserWeight >= 3 && <option value="supervisor">SUPERVISOR</option>}
                          {currentUserWeight >= 4 && <option value="oficial_superior">OFICIAL SUPERIOR</option>}
                          {isDev && <option value="dev">DESENVOLVEDOR</option>}
                        </select>
                      )}
                    </td>
                    <td className="p-4 text-right space-x-2 flex justify-end">
                      {canEdit ? (
                        <>
                          <button onClick={() => setEditingUser({...u})} className="text-[#004b23] dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900 p-2 rounded inline-flex items-center transition" title="Editar Cadastro">
                            <Edit size={18}/>
                          </button>
                          <button onClick={() => handleOpenPasswordConfirm(u)} className="text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900 p-2 rounded inline-flex items-center transition" title="Gerar nova senha provisória">
                            <KeyRound size={18}/>
                          </button>
                        </>
                      ) : (
                        <span className="text-xs text-gray-400 dark:text-gray-500 italic flex items-center h-full pt-2"><Shield size={12} className="mr-1"/> Restrito</span>
                      )}
                      {isDev && !isMe && (
                        <button onClick={() => { if (window.confirm(`Tem a certeza que deseja excluir permanentemente o utilizador ${u.name}?`)) onDeleteUser(u.matricula) }} className="text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900 p-2 rounded inline-flex items-center transition ml-2" title="Excluir Usuário">
                          <UserMinus size={18}/>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: CONFIRMAÇÃO ANTES DE GERAR SENHA */}
      {confirmPasswordUser && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-8 max-w-md w-full shadow-2xl border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-yellow-100 dark:bg-yellow-900 p-3 rounded-full">
                <AlertCircle size={28} className="text-yellow-600 dark:text-yellow-400" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">Gerar Nova Senha</h3>
            </div>

            <div className="bg-yellow-50 dark:bg-yellow-900 border border-yellow-200 dark:border-yellow-700 rounded-lg p-4 mb-6 space-y-3">
              <p className="text-sm font-semibold text-yellow-800 dark:text-yellow-200">⚠️ IMPORTANTE:</p>
              <ul className="text-sm text-yellow-700 dark:text-yellow-300 space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-base mt-0.5">•</span>
                  <span><b>Informe a senha provisória</b> apenas ao Policial <b>{confirmPasswordUser.posto} {confirmPasswordUser.name}</b> (Mat: {confirmPasswordUser.matricula})</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-base mt-0.5">•</span>
                  <span><b>O policial DEVE trocar a senha imediatamente</b> no seu primeiro acesso</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-base mt-0.5">•</span>
                  <span>Nunca compartilhe a senha com outras pessoas</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-base mt-0.5">•</span>
                  <span>Após o policial criar sua própria senha, esta provisória não poderá ser recuperada</span>
                </li>
              </ul>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmPasswordUser(null)}
                className="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-bold py-3 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => handleGeneratePass(confirmPasswordUser)}
                className="flex-1 bg-blue-600 dark:bg-blue-700 hover:bg-blue-700 dark:hover:bg-blue-600 text-white font-bold py-3 rounded-lg transition shadow-lg"
              >
                Confirmar e Gerar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SENHA PROVISÓRIA GERADA */}
      {tempPassData && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-8 max-w-sm w-full shadow-2xl text-center border border-gray-200 dark:border-gray-700">
            <KeyRound size={40} className="mx-auto text-blue-500 dark:text-blue-400 mb-4" />
            <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">Senha Provisória Gerada!</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">Informe esta senha para <b>{tempPassData.user.posto} {tempPassData.user.name}</b> (Matrícula: {tempPassData.user.matricula}).</p>
            <div className="bg-gray-100 dark:bg-gray-700 p-4 rounded-lg text-3xl font-mono tracking-widest font-bold text-[#004b23] dark:text-green-400 border-2 border-dashed border-gray-300 dark:border-gray-600 mb-6">
              {tempPassData.pass}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">⚠️ O policial deve trocar esta senha no primeiro acesso</p>
            <button onClick={() => setTempPassData(null)} className="w-full bg-[#004b23] dark:bg-green-700 hover:bg-green-800 dark:hover:bg-green-600 text-white font-bold py-3 rounded-lg transition shadow-lg">
              Concluir
            </button>
          </div>
        </div>
      )}

      {/* MODAL: EDITAR CADASTRO */}
      {editingUser && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-lg w-full shadow-2xl border border-gray-200 dark:border-gray-700">
            <h3 className="text-xl font-bold text-[#004b23] dark:text-gray-100 mb-4 border-b border-gray-200 dark:border-gray-700 pb-2">Editar Cadastro de Policial</h3>
            <form onSubmit={submitEdit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400">Matrícula (Imutável)</label>
                  <input type="text" disabled className="mt-1 w-full p-2 border border-gray-300 dark:border-gray-600 rounded bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-500 cursor-not-allowed" value={editingUser.matricula} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400">Posto/Graduação</label>
                  <select required className="mt-1 w-full p-2 border border-gray-300 dark:border-gray-600 rounded focus:ring-[#004b23] bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={editingUser.posto} onChange={e => setEditingUser({...editingUser, posto: e.target.value})}>
                    <option value="">Selecione</option>
                    {POSTOS_GRADUACOES.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400">Nome Completo</label>
                <input required type="text" className="mt-1 w-full p-2 border border-gray-300 dark:border-gray-600 rounded focus:ring-[#004b23] uppercase bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={editingUser.nomeCompleto} onChange={e => setEditingUser({...editingUser, nomeCompleto: e.target.value.toUpperCase()})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400">Nome de Guerra</label>
                  <input required type="text" className="mt-1 w-full p-2 border border-gray-300 dark:border-gray-600 rounded focus:ring-[#004b23] uppercase bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={editingUser.name} onChange={e => setEditingUser({...editingUser, name: e.target.value.toUpperCase()})} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400">Telefone Contato</label>
                  <input required type="tel" className="mt-1 w-full p-2 border border-gray-300 dark:border-gray-600 rounded focus:ring-[#004b23] uppercase bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={editingUser.telefone} onChange={e => setEditingUser({...editingUser, telefone: e.target.value})} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400">E-mail</label>
                <input required type="email" className="mt-1 w-full p-2 border border-gray-300 dark:border-gray-600 rounded focus:ring-[#004b23] lowercase bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={editingUser.email} onChange={e => setEditingUser({...editingUser, email: e.target.value.toLowerCase()})} />
              </div>
              <div className="flex space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button type="button" onClick={() => setEditingUser(null)} className="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-bold py-2 rounded hover:bg-gray-300 dark:hover:bg-gray-600 transition">Cancelar</button>
                <button type="submit" className="flex-1 bg-[#ffb703] dark:bg-[#fcd34d] text-[#004b23] dark:text-[#004b23] font-bold py-2 rounded hover:bg-yellow-400 dark:hover:bg-yellow-300 transition shadow">Salvar Alterações</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
