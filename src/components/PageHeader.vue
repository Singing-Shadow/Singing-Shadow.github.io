<script setup lang="ts">
withDefaults(
  defineProps<{
    eyebrow?: string
    title: string
    description?: string
    count?: string
  }>(),
  { eyebrow: '', description: '', count: '' },
)
</script>

<template>
  <header class="page-header">
    <div class="container-wide page-header__inner">
      <div class="page-header__copy">
        <p v-if="eyebrow" class="eyebrow">{{ eyebrow }}</p>
        <h1 class="page-header__title">{{ title }}</h1>
        <p v-if="description" class="page-header__description">{{ description }}</p>
      </div>
      <div class="page-header__aside">
        <span v-if="count" class="page-header__count">{{ count }}</span>
        <slot name="actions" />
      </div>
    </div>
  </header>
</template>

<style scoped>
.page-header {
  padding-top: clamp(40px, 6vw, 72px);
  padding-bottom: clamp(28px, 4vw, 44px);
}

.page-header__inner {
  display: flex;
  gap: 32px;
  align-items: flex-end;
  justify-content: space-between;
}

.page-header__copy {
  max-width: 760px;
}

.page-header__title {
  margin-top: 14px;
  font-family: var(--font-display);
  font-size: clamp(2.8rem, 6.5vw, 5rem);
  font-weight: 600;
  line-height: 0.98;
  letter-spacing: -0.03em;
}

.page-header__description {
  max-width: 60ch;
  margin-top: 18px;
  font-size: 0.95rem;
  line-height: 1.8;
  color: var(--muted);
}

.page-header__aside {
  display: flex;
  flex-direction: column;
  gap: 14px;
  align-items: flex-end;
  padding-bottom: 4px;
}

.page-header__count {
  font-family: var(--font-display);
  font-size: 2.4rem;
  line-height: 1;
  color: var(--line-strong);
}

@media (max-width: 760px) {
  .page-header__inner {
    flex-direction: column;
    align-items: flex-start;
  }

  .page-header__aside {
    align-items: flex-start;
  }
}
</style>
