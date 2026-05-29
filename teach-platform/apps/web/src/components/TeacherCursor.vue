<script setup lang="ts">
import { computed } from 'vue';
import { useWatchStore } from '@/stores/watch';

const watchStore = useWatchStore();

// Map relative 0-1 coordinates to viewport pixels
const cursorStyle = computed(() => {
  if (!watchStore.teacherCursor) return { display: 'none' };
  
  const x = watchStore.teacherCursor.x * window.innerWidth;
  const y = watchStore.teacherCursor.y * window.innerHeight;

  return {
    transform: `translate(${x}px, ${y}px)`,
    display: 'flex'
  };
});
</script>

<template>
  <div class="teacher-cursor" :style="cursorStyle">
    <!-- SVG Pointer matching Vercel/Figma multiplayer style -->
    <svg 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      class="cursor-icon"
    >
      <path 
        d="M5.65376 21.3323C5.30903 21.6747 4.71429 21.4303 4.71429 20.9419V2.85303C4.71429 2.30232 5.38081 2.02676 5.76953 2.4169L21.4921 18.1973C21.8542 18.5608 21.597 19.183 21.084 19.183H12.9829C12.7533 19.183 12.5369 19.2891 12.394 19.4674L5.65376 21.3323Z" 
        fill="#f97316" 
        stroke="white" 
        stroke-width="1.5"
      />
    </svg>
    
    <div class="cursor-label">
      {{ watchStore.teacherCursor?.name || 'Вчитель' }}
    </div>
  </div>
</template>

<style scoped>
.teacher-cursor {
  position: fixed;
  top: 0;
  left: 0;
  pointer-events: none;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  /* Smooth interpolation for cursor movement */
  transition: transform 0.1s linear;
}

.cursor-icon {
  filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
}

.cursor-label {
  background: #f97316; /* orange-500 */
  color: white;
  padding: 2px 8px;
  border-radius: 4px;
  border-top-left-radius: 0;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  margin-top: -2px;
  margin-left: 12px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
}
</style>
