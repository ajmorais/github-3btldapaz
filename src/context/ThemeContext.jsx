import React, { createContext, useContext, useState, useEffect } from 'react';

// Contexto do Tema - Simples e sem dependências externas
const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState('light');
  const [mounted, setMounted] = useState(false);

  // Inicializar tema uma única vez
  useEffect(() => {
    try {
      // Obter tema salvo do localStorage
      const saved = localStorage.getItem('theme_preference');
      const initialTheme = saved === 'dark' ? 'dark' : 'light';

      setTheme(initialTheme);

      // Aplicar classe 'dark' ao elemento <html>
      if (initialTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }

      setMounted(true);
    } catch (error) {
      console.error('Erro ao inicializar tema:', error);
      setTheme('light');
      setMounted(true);
    }
  }, []);

  // Função para alternar tema
  const toggleTheme = () => {
    try {
      const newTheme = theme === 'dark' ? 'light' : 'dark';

      // Salvar no localStorage
      localStorage.setItem('theme_preference', newTheme);

      // Atualizar estado
      setTheme(newTheme);

      // Aplicar classe ao HTML
      if (newTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } catch (error) {
      console.error('Erro ao alternar tema:', error);
    }
  };

  // Renderizar apenas após inicializar (evita SSR issues)
  if (!mounted) {
    return <>{children}</>;
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

// Hook para usar o tema em qualquer componente
export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    // Fallback se usado fora do provider
    return {
      theme: 'light',
      toggleTheme: () => {},
    };
  }
  return context;
};
