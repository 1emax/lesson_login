<script setup lang="ts">
import BaseButton from '@/components/ui/BaseButton.vue';
import { useRouter } from 'vue-router';
import { ArrowLeft } from '@lucide/vue';

const router = useRouter();
</script>

<template>
  <div class="container-wide mt-xl">
    <div class="mb-sm flex items-center gap-md">
      <BaseButton variant="ghost" size="sm" @click="router.push('/teacher')">
        <ArrowLeft :size="16" /> Назад
      </BaseButton>
    </div>

    <div class="analytics-header mb-xl">
      <div>
        <h1 class="mb-xs">📊 AI Аналітика</h1>
        <p class="text-secondary">Порівняння prompt версій та моделей</p>
      </div>
      <div class="flex gap-md">
        <select class="input-base text-sm" style="max-width: 200px;">
          <option>Python — Група А</option>
          <option>Web — Група Б</option>
          <option>Python — Індивідуальний (Петро)</option>
          <option>Всі групи</option>
        </select>
        <select class="input-base text-sm" style="max-width: 180px;">
          <option>Останній місяць</option>
          <option>Останній тиждень</option>
          <option>Останні 3 місяці</option>
          <option>Весь час</option>
        </select>
      </div>
    </div>

    <!-- Chart 1 -->
    <div class="chart-card bg-card border border-border rounded-lg p-lg mb-lg">
      <h3 class="text-lg mb-xs">📈 Прогрес групи по урокам</h3>
      <p class="text-xs text-muted mb-lg">Середня прохідність учнів • лінії розділені за версією prompt</p>

      <div class="chart-area relative h-60 bg-black bg-opacity-30 border border-border rounded-md overflow-hidden p-4 pl-12 pb-8">
        <div class="chart-y-axis absolute left-0 top-4 bottom-8 w-10 flex flex-col justify-between items-end pr-2 text-xs text-muted">
          <span>100%</span>
          <span>75%</span>
          <span>50%</span>
          <span>25%</span>
          <span>0%</span>
        </div>
        <div class="chart-x-axis absolute bottom-0 left-12 right-4 h-8 flex justify-between items-center text-xs text-muted">
          <span>Ур.1</span><span>Ур.2</span><span>Ур.3</span><span>Ур.4</span><span>Ур.5</span><span>Ур.6</span><span>Ур.7</span><span>Ур.8</span>
        </div>
        <div class="chart-grid absolute top-4 left-12 right-4 bottom-8">
          <div class="chart-grid-line absolute left-0 right-0 h-px bg-border" style="top: 0%"></div>
          <div class="chart-grid-line absolute left-0 right-0 h-px bg-border" style="top: 25%"></div>
          <div class="chart-grid-line absolute left-0 right-0 h-px bg-border" style="top: 50%"></div>
          <div class="chart-grid-line absolute left-0 right-0 h-px bg-border" style="top: 75%"></div>
          <div class="chart-grid-line absolute left-0 right-0 h-px bg-border" style="top: 100%"></div>
        </div>

        <svg class="chart-svg absolute top-4 left-12 right-4 bottom-8 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polyline points="6,55 18,48 31,52 43,40" fill="none" stroke="#818cf8" stroke-width="0.8" opacity="0.8"/>
          <polyline points="43,40 56,30 68,25" fill="none" stroke="#34d399" stroke-width="0.8" opacity="0.8"/>
          <polyline points="68,25 81,22 93,18" fill="none" stroke="#fbbf24" stroke-width="0.8" opacity="0.8"/>

          <circle cx="6" cy="55" r="1.5" fill="#818cf8"/>
          <circle cx="18" cy="48" r="1.5" fill="#818cf8"/>
          <circle cx="31" cy="52" r="1.5" fill="#818cf8"/>
          <circle cx="43" cy="40" r="1.5" fill="#818cf8"/>
          <circle cx="56" cy="30" r="1.5" fill="#34d399"/>
          <circle cx="68" cy="25" r="1.5" fill="#34d399"/>
          <circle cx="81" cy="22" r="1.5" fill="#fbbf24"/>
          <circle cx="93" cy="18" r="1.5" fill="#fbbf24"/>
        </svg>
      </div>

      <div class="flex gap-md mt-sm text-xs">
        <div class="flex items-center gap-xs"><div class="w-2 h-2 rounded-sm" style="background: #818cf8"></div> Prompt v1 + Flash 2.0</div>
        <div class="flex items-center gap-xs"><div class="w-2 h-2 rounded-sm" style="background: #34d399"></div> Prompt v2 + Flash 2.0</div>
        <div class="flex items-center gap-xs"><div class="w-2 h-2 rounded-sm" style="background: #fbbf24"></div> Prompt v2 + Flash 2.5</div>
      </div>
    </div>

    <!-- Chart 2 -->
    <div class="chart-card bg-card border border-border rounded-lg p-lg mb-lg">
      <h3 class="text-lg mb-xs">📊 Порівняння prompt версій для P-02 "Генерація частини"</h3>
      <p class="text-xs text-muted mb-lg">Середні показники по всіх згенерованих частинах</p>

      <div class="grid-2 gap-lg">
        <div>
          <p class="text-xs text-muted font-bold mb-sm text-center">Прохідність (%)</p>
          <div class="flex items-end gap-md h-48 px-md justify-center">
            <div class="text-center w-8">
              <div class="w-full rounded-t-sm" style="height: 68%; background: linear-gradient(to top, #6366f1, #818cf8);"></div>
              <div class="text-xs text-muted mt-xs">v1</div>
            </div>
            <div class="text-center w-8">
              <div class="w-full rounded-t-sm" style="height: 79%; background: linear-gradient(to top, #22c55e, #34d399);"></div>
              <div class="text-xs text-muted mt-xs">v2</div>
            </div>
            <div class="text-center w-8">
              <div class="w-full rounded-t-sm" style="height: 85%; background: linear-gradient(to top, #f59e0b, #fbbf24);"></div>
              <div class="text-xs text-muted mt-xs">v3</div>
            </div>
          </div>
        </div>
        
        <div>
          <p class="text-xs text-muted font-bold mb-sm text-center">Середня кількість спроб</p>
          <div class="flex items-end gap-md h-48 px-md justify-center">
            <div class="text-center w-8">
              <div class="w-full rounded-t-sm" style="height: 80%; background: linear-gradient(to top, #6366f1, #818cf8);"></div>
              <div class="text-xs text-muted mt-xs">v1 (3.2)</div>
            </div>
            <div class="text-center w-8">
              <div class="w-full rounded-t-sm" style="height: 55%; background: linear-gradient(to top, #22c55e, #34d399);"></div>
              <div class="text-xs text-muted mt-xs">v2 (2.1)</div>
            </div>
            <div class="text-center w-8">
              <div class="w-full rounded-t-sm" style="height: 42%; background: linear-gradient(to top, #f59e0b, #fbbf24);"></div>
              <div class="text-xs text-muted mt-xs">v3 (1.7)</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Table -->
    <div class="chart-card bg-card border border-border rounded-lg p-lg mb-lg">
      <h3 class="text-lg mb-xs">📋 Детальне порівняння prompt версій</h3>
      <p class="text-xs text-muted mb-lg">P-02 "Генерація частини" — всі версії</p>

      <table class="w-full text-left">
        <thead>
          <tr class="border-b border-border text-xs text-muted uppercase">
            <th class="py-sm">Версія</th>
            <th class="py-sm">Модель</th>
            <th class="py-sm">Частин</th>
            <th class="py-sm">Прохідність</th>
            <th class="py-sm">Спроби</th>
            <th class="py-sm">Якість</th>
            <th class="py-sm">Тренд</th>
          </tr>
        </thead>
        <tbody class="text-sm">
          <tr class="border-b border-border">
            <td class="py-sm"><span class="badge badge-accent">v1</span></td>
            <td class="text-muted">Flash 2.0</td>
            <td>12</td>
            <td>68%</td>
            <td>3.2</td>
            <td><span class="badge badge-warning text-warning bg-warning bg-opacity-20">⭐ 62</span></td>
            <td class="text-muted">—</td>
          </tr>
          <tr class="border-b border-border">
            <td class="py-sm"><span class="badge badge-success">v2</span></td>
            <td class="text-muted">Flash 2.0</td>
            <td>8</td>
            <td>79%</td>
            <td>2.1</td>
            <td><span class="badge badge-success text-success bg-success bg-opacity-20">⭐ 79</span></td>
            <td class="text-success">↑ +17</td>
          </tr>
          <tr class="border-b border-border">
            <td class="py-sm"><span class="badge badge-warning">v3</span></td>
            <td class="text-muted">Flash 2.5</td>
            <td>5</td>
            <td>85%</td>
            <td>1.7</td>
            <td><span class="badge badge-success text-success bg-success bg-opacity-20">⭐ 87</span></td>
            <td class="text-success">↑ +8</td>
          </tr>
        </tbody>
      </table>
    </div>

  </div>
</template>

<style scoped>
.analytics-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}
.input-base {
  background: var(--bg-primary);
  border: 1px solid var(--border);
  color: var(--text-bright);
  padding: 0.4rem 0.8rem;
  border-radius: var(--radius-sm);
  outline: none;
}
</style>
