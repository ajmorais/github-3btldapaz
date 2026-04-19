// Utilitários para gerenciamento de tema

export const getStoredTheme = () => {
  try {
    return localStorage?.getItem('theme_preference') || 'light';
  } catch {
    return 'light';
  }
};

export const saveTheme = (theme) => {
  try {
    localStorage?.setItem('theme_preference', theme);
  } catch {
    // Falha silenciosa
  }
};

export const applyTheme = (theme) => {
  try {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    saveTheme(theme);
  } catch {
    // Falha silenciosa
  }
};
