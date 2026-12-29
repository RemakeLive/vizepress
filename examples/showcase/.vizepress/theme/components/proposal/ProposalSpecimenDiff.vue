<script setup lang="ts">
import { diffLines } from './proposalContent'
import ProposalCodeDiff from './ProposalCodeDiff.vue'
</script>

<template>
  <ProposalCodeDiff :lines="diffLines" label="Code diff example" />
</template>
