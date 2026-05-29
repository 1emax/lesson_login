<template>
  <div class="page">
    <AppTopbar role="teacher" />
    <main class="container-wide analytics-content stack-lg">
      <header class="section-title">
        <div>
          <RouterLink class="btn btn--ghost btn--sm" to="/teacher">{{ t("common.back") }}</RouterLink>
          <h1>{{ t("analytics.title") }}</h1>
          <p class="secondary">Prompt versioning is treated as product data, not as hidden implementation detail.</p>
        </div>
        <span class="badge badge--accent">P-02 v3 active</span>
      </header>

      <section class="grid-3">
        <StatCard :icon="Sparkles" value="87" label="якість P-02 v3" />
        <StatCard :icon="TrendingUp" value="+17" label="приріст після v2" />
        <StatCard :icon="Coins" value="$0.003" label="середня генерація" />
      </section>

      <section class="card">
        <div class="card__body stack">
          <div class="section-title">
            <h2>Прохідність після зміни prompt</h2>
          </div>
          <div class="chart">
            <div class="chart__line chart__line--old"></div>
            <div class="chart__line chart__line--new"></div>
            <div class="chart__marker marker-1">v2</div>
            <div class="chart__marker marker-2">Flash</div>
          </div>
          <p class="secondary">
            Після переходу на prompt v2 прохідність умовно зросла з 68% до 79%.
            Це демо-графік, але структура даних має підтримувати реальне порівняння.
          </p>
        </div>
      </section>

      <section class="card">
        <div class="card__body stack">
          <div class="section-title">
            <h2>Prompt templates</h2>
            <button class="btn btn--secondary" type="button">Новий prompt</button>
          </div>

          <div class="prompt-list">
            <article v-for="prompt in prompts" :key="prompt.code" class="prompt-row">
              <span class="badge badge--accent">{{ prompt.code }}</span>
              <div>
                <strong>{{ prompt.name }}</strong>
                <p class="muted">{{ prompt.category }} · {{ prompt.usage }} використань</p>
              </div>
              <span class="badge" :class="prompt.score >= 80 ? 'badge--success' : 'badge--warning'">⭐ {{ prompt.score }}</span>
              <button class="btn btn--ghost btn--sm" type="button">Редагувати</button>
            </article>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="card__body stack">
          <h2>Що зберігати при кожній генерації</h2>
          <div class="grid-3">
            <div class="metric-box">prompt_version_id</div>
            <div class="metric-box">model + config</div>
            <div class="metric-box">input/output JSON</div>
            <div class="metric-box">teacher edited?</div>
            <div class="metric-box">student pass rate</div>
            <div class="metric-box">help request rate</div>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { Coins, Sparkles, TrendingUp } from "@lucide/vue";
import AppTopbar from "@/components/AppTopbar.vue";
import StatCard from "@/components/StatCard.vue";
import { useI18n } from "@/composables/useI18n";

const { t } = useI18n();

const prompts = [
  { code: "P-01", name: "План теми", category: "content", usage: 14, score: 81 },
  { code: "P-02", name: "Генерація частини", category: "content", usage: 28, score: 87 },
  { code: "P-07", name: "Групове домашнє завдання", category: "homework", usage: 8, score: 74 },
  { code: "P-10", name: "Пояснення помилки", category: "lesson", usage: 156, score: 91 },
  { code: "P-13", name: "Підсумок уроку", category: "lesson", usage: 5, score: 68 }
];
</script>

<style scoped>
.analytics-content {
  padding: 24px 0 48px;
}

.chart {
  position: relative;
  min-height: 260px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background:
    linear-gradient(var(--border) 1px, transparent 1px) 0 0 / 100% 25%,
    var(--bg-input);
  overflow: hidden;
}

.chart__line {
  position: absolute;
  left: 8%;
  right: 8%;
  height: 4px;
  border-radius: 999px;
  transform-origin: left center;
}

.chart__line--old {
  top: 58%;
  width: 42%;
  background: var(--accent);
  transform: rotate(-8deg);
}

.chart__line--new {
  top: 42%;
  left: 45%;
  width: 44%;
  background: var(--success);
  transform: rotate(-9deg);
}

.chart__marker {
  position: absolute;
  top: 16px;
  padding: 4px 8px;
  border-radius: var(--radius-sm);
  background: var(--warning-dim);
  color: var(--warning);
  font-weight: 800;
  font-size: 0.8rem;
}

.marker-1 {
  left: 43%;
}

.marker-2 {
  left: 70%;
}

.prompt-list {
  display: grid;
  gap: 10px;
}

.prompt-row {
  display: grid;
  grid-template-columns: auto 1fr auto auto;
  gap: 12px;
  align-items: center;
  padding: 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
}

.metric-box {
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--bg-input);
  font-weight: 800;
  color: var(--text-bright);
}

@media (max-width: 760px) {
  .prompt-row {
    grid-template-columns: 1fr;
  }
}
</style>
