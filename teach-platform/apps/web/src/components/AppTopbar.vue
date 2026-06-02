<template>
  <nav class="topbar">
    <div class="topbar__inner">
      <RouterLink class="brand" :to="homeTo">
        <span class="brand__mark">SF</span>
        <span>{{ t("app.name") }}</span>
      </RouterLink>

      <div class="topbar__nav">
        <RouterLink class="nav-link" to="/student">{{ t("nav.student") }}</RouterLink>
        <RouterLink class="nav-link" to="/teacher">{{ t("nav.teacher") }}</RouterLink>
        <RouterLink class="nav-link" to="/teacher/courses">{{ t("nav.courses") }}</RouterLink>
        <RouterLink class="nav-link" to="/teacher/lesson/g_python_a">{{ t("nav.lesson") }}</RouterLink>
        <RouterLink class="nav-link" to="/teacher/homework">{{ t("nav.homework") }}</RouterLink>
        <RouterLink class="nav-link" to="/teacher/analytics/ai">{{ t("nav.analytics") }}</RouterLink>
      </div>

      <div class="topbar__actions">
        <button class="btn btn--ghost btn--sm" type="button" @click="toggleLocale">
          {{ appStore.locale.toUpperCase() }}
        </button>
        <button class="btn icon-btn" type="button" :aria-label="t('common.theme')" @click="appStore.toggleTheme()">
          <Sun v-if="appStore.theme === 'dark'" :size="17" />
          <Moon v-else :size="17" />
        </button>
        <div class="avatar" :title="profileName">{{ initials }}</div>
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { Moon, Sun } from "@lucide/vue";
import { useI18n } from "@/composables/useI18n";
import { useAppStore } from "@/stores/app";

const props = defineProps<{
  role?: "student" | "teacher";
}>();

const appStore = useAppStore();
const { t } = useI18n();

const profile = computed(() => (props.role === "teacher" ? appStore.teacher : appStore.currentStudent));
const initials = computed(() => profile.value.initials);
const profileName = computed(() => profile.value.name);
const homeTo = computed(() => (props.role === "teacher" ? "/teacher" : "/student"));

function toggleLocale() {
  appStore.setLocale(appStore.locale === "uk" ? "ru" : "uk");
}
</script>
