<script setup lang="ts">
import {
  migrationCommand,
  migrationLines,
  migrationSection,
} from './proposalContent'
import ProposalAction from './ProposalAction.vue'
import ProposalCodeDiff from './ProposalCodeDiff.vue'
</script>

<template>
  <section class="ProposalMigration" aria-labelledby="proposal-migration-title">
    <div class="proposal-container ProposalMigration-grid">
      <div class="ProposalMigration-copy">
        <p class="proposal-kicker">{{ migrationSection.kicker }}</p>
        <h2 id="proposal-migration-title" class="proposal-section-title">
          {{ migrationSection.title }}
        </h2>
        <p class="ProposalMigration-text">{{ migrationSection.text }}</p>

        <ul class="ProposalMigration-facts" role="list">
          <li class="ProposalMigration-fact">
            <span class="ProposalMigration-dot" aria-hidden="true" />
            <span>
              Existing
              <code class="ProposalMigration-code">.vitepress</code>
              config and theme
            </span>
          </li>
          <li class="ProposalMigration-fact">
            <span class="ProposalMigration-dot" aria-hidden="true" />
            <span>
              CLI aliases
              <code class="ProposalMigration-code">vizepress</code>,
              <code class="ProposalMigration-code">vizedocs</code>,
              <code class="ProposalMigration-code">vitepress</code>
            </span>
          </li>
          <li class="ProposalMigration-fact">
            <span class="ProposalMigration-dot" aria-hidden="true" />
            <span>
              Move to
              <code class="ProposalMigration-code">@remakelive/vizepress</code>
              when ready
            </span>
          </li>
        </ul>

        <ProposalAction :href="migrationSection.action.href" variant="outline">
          {{ migrationSection.action.label }}
        </ProposalAction>
      </div>

      <div
        class="ProposalMigration-window"
        role="group"
        aria-label="package.json dependency change"
      >
        <div class="proposal-window-bar">
          package.json
          <span class="ProposalMigration-windowNote">dependency change</span>
        </div>
        <ProposalCodeDiff
          :lines="migrationLines"
          label="Replace the VitePress version with the VizePress archive"
        />
        <div class="ProposalMigration-command">
          <span class="ProposalMigration-prompt" aria-hidden="true">$</span>
          <code>{{ migrationCommand }}</code>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.ProposalMigration {
  padding-block: 1rem 3.5rem;
}

.ProposalMigration-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2rem;
  align-items: center;
}

.ProposalMigration-copy {
  min-width: 0;
}

.ProposalMigration-text {
  margin: 0.75rem 0 0;
  max-inline-size: 54ch;
  font-size: 1rem;
  line-height: 1.65;
  color: var(--vp-landing-text-muted);
  text-wrap: pretty;
}

.ProposalMigration-facts {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  margin: 1.35rem 0 1.5rem;
  padding: 0;
  list-style: none;
}

.ProposalMigration-fact {
  display: flex;
  align-items: baseline;
  gap: 0.55rem;
  font-size: 0.9rem;
  line-height: 1.55;
  color: var(--vp-landing-text);
}

.ProposalMigration-dot {
  flex: none;
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 999px;
  background-color: var(--vp-landing-accent);
  transform: translateY(-0.1rem);
}

.ProposalMigration-code {
  padding: 0.06rem 0.32rem;
  border-radius: 5px;
  background-color: var(--vp-landing-code-bg);
  color: var(--vp-landing-code-text);
  font-family: var(--vp-font-family-mono);
  font-size: 0.8em;
  overflow-wrap: anywhere;
}

.ProposalMigration-window {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--vp-stage-border);
  border-radius: var(--proposal-radius, 16px);
  background-color: var(--vp-stage-code);
  color: var(--vp-stage-text);
  box-shadow: var(--vp-landing-shadow);
}

.ProposalMigration-window :deep(.ProposalCodeDiff) {
  padding: 0.85rem 0.9rem 0.95rem;
  border: 0;
  border-radius: 0;
  background-color: transparent;
}

.ProposalMigration-windowNote {
  margin-inline-start: 0.4rem;
  color: var(--vp-stage-muted);
}

.ProposalMigration-command {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.45rem;
  padding-block: 0.7rem;
  padding-inline: 0.9rem;
  border-top: 1px solid var(--vp-stage-border);
  background-color: var(--vp-stage-raised);
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  line-height: 1.6;
  color: var(--vp-stage-text);
  overflow-wrap: anywhere;
}

.ProposalMigration-prompt {
  color: var(--vp-stage-live);
  font-weight: 700;
}

.ProposalMigration-command code {
  font-family: inherit;
  font-size: inherit;
  color: inherit;
  overflow-wrap: anywhere;
}

@media (min-width: 60rem) {
  .ProposalMigration {
    padding-block: 1rem 4.25rem;
  }

  .ProposalMigration-grid {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 3.5rem;
  }
}
</style>
