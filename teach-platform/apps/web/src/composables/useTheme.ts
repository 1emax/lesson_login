import { ref, onMounted } from 'vue';

const isLightMode = ref(false);

export function useTheme() {
  const initTheme = () => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
      isLightMode.value = true;
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      isLightMode.value = false;
      document.documentElement.removeAttribute('data-theme');
    }
  };

  const toggleTheme = () => {
    isLightMode.value = !isLightMode.value;
    if (isLightMode.value) {
      document.documentElement.setAttribute('data-theme', 'light');
      localStorage.setItem('theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('theme', 'dark');
    }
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
