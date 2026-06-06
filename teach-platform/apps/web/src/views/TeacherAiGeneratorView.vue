<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { api } from '@/api';

interface GenerationVariant {
  id: string;
  variantIndex: number;
  status: string;
  model: string;
  teacherComments: string | null;
  inputJson: string;
  outputJson: string;
  createdAt: string;
}

interface GenerationSet {
  id: string;
  scopeType: string;
  courseId: string | null;
  themeId: string | null;
  partId: string | null;
  variantCount: number;
  pauseMs: number;
  variants: GenerationVariant[];
}

const route = useRoute();
const variantCount = ref(3);
const pauseMs = ref(10000);
const teacherComments = ref('');
const regenerationComment = ref('');
const generationSet = ref<GenerationSet | null>(null);
const activeVariantId = ref('');
const isGenerating = ref(false);
const error = ref('');

const scope = computed(() => ({
  scopeType: route.params.partId ? 'part' : (route.params.themeId ? 'theme' : (route.params.courseId ? 'course' : 'generic')),
  courseId: typeof route.params.courseId === 'string' ? route.params.courseId : undefined,
  themeId: typeof route.params.themeId === 'string' ? route.params.themeId : undefined,
  partId: typeof route.params.partId === 'string' ? route.params.partId : undefined
}));

const activeVariant = computed(() => {
  return generationSet.value?.variants.find(variant => variant.id === activeVariantId.value) || generationSet.value?.variants[0] || null;
});

const parsedOutput = computed(() => {
  if (!activeVariant.value) return null;
  try {
    return JSON.parse(activeVariant.value.outputJson);
  } catch {
    return { title: `Варіант ${activeVariant.value.variantIndex}`, raw: activeVariant.value.outputJson };
  }
});

const startGeneration = async () => {
  isGenerating.value = true;
  error.value = '';
  try {
    const response = await api.post('/prompts/generation-sets', {
      ...scope.value,
      variantCount: variantCount.value,
      pauseMs: pauseMs.value,
      teacherComments: teacherComments.value
    });
    generationSet.value = response.data;
    activeVariantId.value = generationSet.value?.variants[0]?.id || '';
  } catch (generateError) {
    console.error(generateError);
    error.value = 'Не вдалося згенерувати варіанти.';
  } finally {
    isGenerating.value = false;
  }
};

const regenerateOne = async () => {
  if (!generationSet.value) return;
  isGenerating.value = true;
  error.value = '';
  try {
    const response = await api.post(`/prompts/generation-sets/${generationSet.value.id}/variants`, {
      teacherComments: regenerationComment.value
    });
    const updatedSet = response.data as GenerationSet;
    generationSet.value = updatedSet;
    activeVariantId.value = updatedSet.variants.at(-1)?.id || '';
    regenerationComment.value = '';
  } catch (generateError) {
    console.error(generateError);
    error.value = 'Не вдалося перегенерувати варіант.';
  } finally {
    isGenerating.value = false;
  }
};
</script>

<template>
  <div class="container-wide mt-xl">
    <div class="generator-layout">
      <aside class="generator-panel">
        <RouterLink v-if="scope.courseId" class="btn btn-ghost btn-sm mb-md" :to="`/teacher/courses/${scope.courseId}`">
          ← До курсу
        </RouterLink>
        <h1 class="mb-sm">🤖 AI Генерація контенту</h1>
        <p class="text-secondary text-sm mb-lg">Варіанти зберігаються і не замінюють попередні результати.</p>

        <label class="form-label" for="variant-count">Кількість варіантів</label>
        <input id="variant-count" v-model.number="variantCount" class="generator-input" type="number" min="1" max="6" aria-label="Кількість варіантів">

        <label class="form-label" for="pause-ms">Пауза між запитами</label>
        <input id="pause-ms" v-model.number="pauseMs" class="generator-input" type="number" min="0" max="60000" step="1000" aria-label="Пауза між запитами">

        <label class="form-label" for="teacher-comments">Коментар для AI</label>
        <textarea id="teacher-comments" v-model="teacherComments" class="generator-input" rows="4" aria-label="Коментар для AI"></textarea>

        <button class="btn btn-primary btn-block mt-md" type="button" :disabled="isGenerating" @click="startGeneration">
          {{ isGenerating ? 'Генерую...' : 'Згенерувати' }}
        </button>
      </aside>

      <main class="generator-output">
        <div v-if="error" class="generator-card generator-card--error">{{ error }}</div>
        <div v-if="!generationSet" class="generator-card generator-empty">
          Запусти генерацію, щоб побачити варіанти.
        </div>

        <template v-else>
          <div class="variant-tabs">
            <button
              v-for="variant in generationSet.variants"
              :key="variant.id"
              :data-testid="`variant-tab-${variant.variantIndex}`"
              class="variant-tab"
              :class="{ active: activeVariantId === variant.id }"
              type="button"
              @click="activeVariantId = variant.id"
            >
              Варіант {{ variant.variantIndex }}
            </button>
          </div>

          <section v-if="activeVariant" class="generator-card">
            <div class="variant-header">
              <div>
                <h2 data-testid="active-variant-title">Варіант {{ activeVariant.variantIndex }}</h2>
                <p class="text-secondary text-sm">{{ activeVariant.model }} • {{ new Date(activeVariant.createdAt).toLocaleString('uk-UA') }}</p>
              </div>
              <span class="badge badge-accent text-xs">{{ activeVariant.status }}</span>
            </div>

            <pre class="variant-json"><code>{{ JSON.stringify(parsedOutput, null, 2) }}</code></pre>

            <div class="regen-box">
              <label class="form-label" for="regen-comment">Коментар для перегенерації</label>
              <div class="regen-row">
                <input id="regen-comment" v-model="regenerationComment" class="generator-input" type="text" aria-label="Коментар для перегенерації">
                <button class="btn btn-secondary btn-sm" type="button" :disabled="isGenerating" @click="regenerateOne">
                  Перегенерувати один
                </button>
              </div>
            </div>
          </section>
        </template>
      </main>
    </div>
  </div>
</template>

<style scoped>
.generator-layout {
  display: grid;
  grid-template-columns: 340px 1fr;
  gap: 1.5rem;
  align-items: start;
}

.generator-panel,
.generator-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 1rem;
}

.generator-panel {
  position: sticky;
  top: calc(var(--topbar-height) + 1rem);
}

.generator-input {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: rgba(6, 9, 15, 0.48);
  color: var(--text);
  padding: 0.65rem 0.75rem;
  font-family: inherit;
  margin-bottom: 0.8rem;
}

.variant-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.variant-tab {
  border: 1px solid var(--border);
  background: rgba(6, 9, 15, 0.4);
  color: var(--text-secondary);
  border-radius: var(--radius-md);
  padding: 0.55rem 0.75rem;
  cursor: pointer;
}

.variant-tab.active {
  color: var(--text-bright);
  border-color: var(--accent);
  background: var(--accent-dim);
}

.variant-header,
.regen-row {
  display: flex;
  gap: 0.75rem;
  justify-content: space-between;
  align-items: flex-start;
}

.variant-json {
  background: var(--bg-code);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 1rem;
  overflow-x: auto;
  min-height: 220px;
}

.generator-card--error {
  color: var(--error);
  border-color: rgba(248, 113, 113, 0.24);
}

@media (max-width: 900px) {
  .generator-layout {
    grid-template-columns: 1fr;
  }

  .generator-panel {
    position: static;
  }
}
</style>
