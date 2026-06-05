import { ref, onMounted } from 'vue';

const isLightMode = ref(false);

export function useTheme() {
  const applyTheme = (theme: 'dark' | 'light') => {
    isLightMode.value = theme === 'light';
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    localStorage.setItem('skillforge-theme', theme);
  };

  const initTheme = () => {
    const savedTheme = localStorage.getItem('theme') || localStorage.getItem('skillforge-theme');
    applyTheme(savedTheme === 'light' ? 'light' : 'dark');
  };

  const toggleTheme = () => {
    applyTheme(isLightMode.value ? 'dark' : 'light');
  };

  onMounted(() => {
    initTheme();
  });

  return {
    isLightMode,
    toggleTheme,
    initTheme
  };
}
