<template>
  <main class="page page--plain login-page">
    <section class="login-shell card">
      <div class="card__body stack-lg">
        <div class="login-brand">
          <div class="brand__mark">SF</div>
          <h1>{{ t("app.name") }}</h1>
          <p class="secondary">{{ t("auth.tagline") }}</p>
        </div>

        <div class="login-tabs">
          <button class="btn btn--secondary" type="button" @click="mode = 'login'">{{ t("auth.login") }}</button>
          <button class="btn btn--ghost" type="button" @click="mode = 'register'">{{ t("auth.register") }}</button>
        </div>

        <form v-if="mode === 'login'" class="stack" @submit.prevent="goStudent">
          <input class="input" type="email" :placeholder="t('auth.email')" autocomplete="email" />
          <input class="input" type="password" :placeholder="t('auth.password')" autocomplete="current-password" />
          <button class="btn btn--primary" type="submit">
            <LogIn :size="16" />
            {{ t("auth.login") }}
          </button>
          <button class="btn btn--ghost" type="button" @click="goTeacher">
            <ShieldCheck :size="16" />
            {{ t("auth.teacherDemo") }}
          </button>
        </form>

        <form v-else class="stack" @submit.prevent="registered = true">
          <input class="input" type="text" :placeholder="t('auth.name')" autocomplete="name" />
          <input class="input" type="email" :placeholder="t('auth.email')" autocomplete="email" />
          <input class="input" type="password" :placeholder="t('auth.password')" autocomplete="new-password" />
          <button class="btn btn--primary" type="submit">{{ t("auth.register") }}</button>
          <p v-if="registered" class="success">{{ t("auth.waiting") }}</p>
        </form>

        <div class="login-footer">
          <button class="btn btn--ghost btn--sm" type="button" @click="toggleLocale">
            {{ appStore.locale.toUpperCase() }}
          </button>
          <button class="btn btn--ghost btn--sm" type="button" @click="appStore.toggleTheme()">
            {{ appStore.theme === "dark" ? "Light" : "Dark" }}
          </button>
        </div>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { LogIn, ShieldCheck } from "@lucide/vue";
import { useI18n } from "@/composables/useI18n";
import { useAppStore } from "@/stores/app";

const router = useRouter();
const appStore = useAppStore();
const { t } = useI18n();
const mode = ref<"login" | "register">("login");
const registered = ref(false);

function goStudent() {
  appStore.setRole("student");
  router.push("/student");
}

function goTeacher() {
  appStore.setRole("teacher");
  router.push("/teacher");
}

function toggleLocale() {
  appStore.setLocale(appStore.locale === "uk" ? "ru" : "uk");
}
</script>

<style scoped>
.login-page {
  display: grid;
  place-items: center;
  padding: 24px;
}

.login-shell {
  width: min(430px, 100%);
}

.login-brand {
  display: grid;
  justify-items: center;
  gap: 10px;
  text-align: center;
}

.login-brand .brand__mark {
  width: 54px;
  height: 54px;
  font-size: 1.05rem;
}

.login-brand h1 {
  color: var(--text-bright);
  font-size: 2rem;
}

.login-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.login-footer {
  display: flex;
  justify-content: center;
  gap: 8px;
}
</style>
