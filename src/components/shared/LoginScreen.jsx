import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { LOGO_URL, PLANILHA_EFETIVO_URL } from '../../constants/appConstants';
import { POSTOS_GRADUACOES } from '../../constants/serviceConstants';
import { normalizeMatricula, formatMatricula, matriculasMatch } from '../../utils/stringUtils';

export default function LoginScreen({ onLogin, onChangePassword, onRegister, showToast })  {
    const [mode, setMode] = useState('login'); 
    const [matricula, setMatricula] = useState('');
    const [pass, setPass] = useState('');
    const [newPass, setNewPass] = useState('');
    const [loading, setLoading] = useState(false);
  
    const [regData, setRegData] = useState({ posto: '', nomeCompleto: '', nomeGuerra: '', email: '', telefone: '', password: '', confirmPassword: '' });
  
    const handleMatriculaChange = (val, setterFunction) => {
      setterFunction(formatMatricula(val));
    };
  
    const buscarPlanilhaEfetivo = async () => {
      if (!matricula) return showToast("Digite a matrícula primeiro.", "error");
      setLoading(true);
      try {
        const response = await fetch(PLANILHA_EFETIVO_URL);
        const text = await response.text();
        const match = text.match(/google\.visualization\.Query\.setResponse\(([\s\S\w]+)\);/);
        if (match && match[1]) {
          const json = JSON.parse(match[1]);
          const rows = json.table.rows.map(r => r.c.map(cell => cell && cell.v != null ? String(cell.v).trim() : ''));
          const busca = normalizeMatricula(matricula.trim().toUpperCase());
          const found = rows.find(r => r[0] && matriculasMatch(String(r[0]).trim().toUpperCase(), busca));
          if (found) {
             setRegData(prev => ({
               ...prev, posto: found[1] || prev.posto, nomeCompleto: found[2] ? found[2].toUpperCase() : prev.nomeCompleto,
               nomeGuerra: found[3] ? found[3].toUpperCase() : prev.nomeGuerra, email: found[4] ? found[4].toLowerCase() : prev.email
             }));
             showToast("Dados do PM encontrados e preenchidos!", "success");
          } else {
             showToast("Matrícula não encontrada na Planilha Geral.", "info");
          }
        } else { showToast("Erro ao processar o formato da Planilha.", "error"); }
      } catch (e) {
        showToast("Não foi possível aceder à planilha pública.", "error");
      } finally { setLoading(false); }
    };
  
    const handleSubmit = async (e) => {
      e.preventDefault();
      setLoading(true);
      if (mode === 'login') await onLogin(matricula, pass);
      else if (mode === 'change_password') {
        const success = await onChangePassword(matricula, pass, newPass);
        if (success) { setMode('login'); setPass(''); setNewPass(''); }
      } else if (mode === 'register') {
        if (!regData.posto) { showToast("Por favor, selecione o seu Posto/Graduação.", "error"); setLoading(false); return; }
        if (regData.password !== regData.confirmPassword) { alert("A senha e a confirmação não coincidem."); setLoading(false); return; }
        const success = await onRegister({ matricula, ...regData });
        if (success) {
           setMode('login'); setMatricula(''); setPass('');
           setRegData({ posto: '', nomeCompleto: '', nomeGuerra: '', email: '', telefone: '', password: '', confirmPassword: '' });
        }
      }
      setLoading(false);
    };
  
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900 dark:bg-gray-950 bg-opacity-95 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] p-4">
        <div className={`bg-white dark:bg-gray-900 p-8 rounded-xl shadow-2xl w-full ${mode === 'register' ? 'max-w-2xl' : 'max-w-md'} border-t-8 border-[#004b23] dark:border-[#003d1a] transition-all duration-300`}>
          <div className="flex flex-col items-center mb-6">
            <img src={LOGO_URL} alt="Brasão 3º BPM" className="w-20 h-24 mb-4 object-contain drop-shadow-md" />
            <h1 className="text-2xl font-bold text-[#004b23] dark:text-gray-100 text-center">3º Batalhão PMCE</h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm font-semibold">
              {mode === 'login' ? 'OPERACIONAL' : mode === 'register' ? 'Cadastro de PM' : 'Alteração de Senha'}
            </p>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            {(mode === 'login' || mode === 'change_password') && (
              <div className="animate-fadeIn">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Matrícula (Ex:123456X))</label>
                  <input required type="text" className="mt-1 w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-[#004b23] focus:border-[#004b23] dark:bg-gray-800 dark:text-gray-100 uppercase font-mono tracking-widest text-lg" value={matricula} onChange={e => handleMatriculaChange(e.target.value, setMatricula)} placeholder="000000" />
                </div>
                <div className="mt-4">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">{mode === 'login' ? 'Senha' : 'Senha Atual'}</label>
                  <input required type="password" className="mt-1 w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-[#004b23] focus:border-[#004b23] dark:bg-gray-800 dark:text-gray-100" value={pass} onChange={e => setPass(e.target.value)} placeholder="A sua senha..." />
                </div>
                {mode === 'change_password' && (
                  <div className="mt-4">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Nova Senha</label>
                    <input required type="password" className="mt-1 w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-[#004b23] focus:border-[#004b23] dark:bg-gray-800 dark:text-gray-100" value={newPass} onChange={e => setNewPass(e.target.value)} placeholder="Digite a nova senha..." />
                  </div>
                )}
              </div>
            )}
  
            {mode === 'register' && (
              <div className="animate-fadeIn">
                <div className="flex flex-col md:flex-row gap-4 mb-4 items-end bg-blue-50 dark:bg-gray-800 p-4 rounded-lg border border-blue-200 dark:border-gray-700">
                  <div className="flex-1 w-full">
                    <label className="block text-xs font-bold text-blue-800 dark:text-blue-300 uppercase mb-1">Matrícula (Ex: 123456X)</label>
                    <input required type="text" className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg uppercase font-mono dark:bg-gray-800 dark:text-gray-100" value={matricula} onChange={e => handleMatriculaChange(e.target.value, setMatricula)} placeholder="000000" />
                  </div>
                  <button type="button" onClick={buscarPlanilhaEfetivo} disabled={loading || !matricula} className="bg-blue-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-700 flex items-center shadow disabled:opacity-50">
                    <Search size={18} className="mr-2"/> Buscar Cadastro (Planilha)
                  </button>
                </div>
  
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Posto/Graduação</label>
                    <select required className="mt-1 w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-800 dark:text-gray-100" value={regData.posto} onChange={e => setRegData({...regData, posto: e.target.value})}>
                      <option value="">Selecione</option>
                      {POSTOS_GRADUACOES.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Nome Completo</label>
                    <input required type="text" className="mt-1 w-full p-2 border rounded-lg uppercase" value={regData.nomeCompleto} onChange={e => setRegData({...regData, nomeCompleto: e.target.value.toUpperCase()})} />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Nome de Guerra</label>
                    <input required type="text" className="mt-1 w-full p-2 border rounded-lg uppercase" value={regData.nomeGuerra} onChange={e => setRegData({...regData, nomeGuerra: e.target.value.toUpperCase()})} placeholder="Ex: SILVA" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Telefone Contato</label>
                    <input required type="tel" className="mt-1 w-full p-2 border rounded-lg uppercase" value={regData.telefone} onChange={e => setRegData({...regData, telefone: e.target.value.toUpperCase()})} placeholder="(88) 99999-9999" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">E-mail</label>
                    <input required type="email" className="mt-1 w-full p-2 border rounded-lg lowercase" value={regData.email} onChange={e => setRegData({...regData, email: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Criar Senha</label>
                    <input required type="password" className="mt-1 w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-800 dark:text-gray-100" value={regData.password} onChange={e => setRegData({...regData, password: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Confirmar Senha</label>
                    <input required type="password" className="mt-1 w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-800 dark:text-gray-100" value={regData.confirmPassword} onChange={e => setRegData({...regData, confirmPassword: e.target.value})} />
                  </div>
                </div>
              </div>
            )}
  
            <button disabled={loading} type="submit" className="w-full bg-[#004b23] dark:bg-[#003d1a] text-white font-bold py-3 rounded-lg hover:bg-green-800 dark:hover:bg-green-900 transition shadow-lg mt-6 disabled:opacity-50">
              {loading ? 'PROCESSANDO...' : mode === 'login' ? 'ENTRAR NO SISTEMA' : mode === 'register' ? 'CONCLUIR CADASTRO' : 'SALVAR NOVA SENHA'}
            </button>
  
            <div className="flex flex-col space-y-2 mt-4 text-center">
              {mode === 'login' && (
                <>
                  <button type="button" onClick={() => {setMode('register'); setMatricula(''); setPass('');}} className="text-sm text-gray-600 dark:text-gray-400 hover:text-[#004b23] dark:hover:text-[#fcd34d] font-bold">Não tem acesso? Cadastre-se</button>
                  <button type="button" onClick={() => {setMode('change_password'); setPass('');}} className="text-sm text-gray-500 dark:text-gray-400 hover:text-[#004b23] dark:hover:text-[#fcd34d] underline">Esqueci/Alterar minha senha</button>
                </>
              )}
              {mode !== 'login' && (
                <button type="button" onClick={() => {setMode('login'); setMatricula(''); setPass('');}} className="text-sm text-gray-500 hover:text-[#004b23] font-bold underline">Voltar para a tela de Login</button>
              )}
            </div>
          </form>
        </div>
      </div>
    );
  }