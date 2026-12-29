<script setup lang="ts">
import { tableRows } from './proposalContent'
</script>

<template>
  <table class="ProposalTable">
    <caption class="proposal-sr">File and route examples</caption>
    <thead>
      <tr>
        <th scope="col">File</th>
        <th scope="col">Route</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="row in tableRows" :key="row.file">
        <td>
          <code class="ProposalTable-code">{{ row.file }}</code>
        </td>
        <td>{{ row.route }}</td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped>
.ProposalTable {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
  line-height: 1.5;
}

.ProposalTable th {
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--vp-landing-border-strong);
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.5;
  letter-spacing: 0.06em;
  text-align: left;
  text-transform: uppercase;
  color: var(--vp-landing-text-muted);
}

.ProposalTable td {
  padding-block: 0.55rem;
  border-bottom: 1px solid var(--vp-landing-border);
  color: var(--vp-landing-text);
  vertical-align: middle;
}

.ProposalTable tr:last-child td {
  border-bottom: 0;
}

.ProposalTable-code {
  display: inline-block;
  padding: 0.1rem 0.35rem;
  border-radius: 5px;
  background-color: var(--vp-landing-code-bg);
  color: var(--vp-landing-code-text);
  font-family: var(--vp-font-family-mono);
  font-size: 0.78rem;
  overflow-wrap: anywhere;
}
</style>
