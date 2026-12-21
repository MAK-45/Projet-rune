<script lang="ts">
  import { roundTerms, type PublicImpact } from './roundTerms';
  let { id, impact }: { id: string; impact?: PublicImpact } = $props();
  let terms = $derived(roundTerms(id, impact));
</script>

<span class="terms">
  <span class={{ free: !terms.cost }}
    ><span>Coût</span>{terms.cost ?? 'Gratuit'}</span
  >
  <span class="gain"><span>Bénéfice</span>{terms.benefit}</span>
</span>

<style>
  .terms {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
    width: 100%;
    text-align: left;
    overflow-wrap: anywhere;
  }
  .terms > span {
    display: block;
    color: #ff9596;
    background: #4b282f;
    border-radius: 7px;
    border-left: 3px solid;
    padding: 7px 9px;
    font: bold 0.92rem/1.2 var(--body);
  }
  .terms .free {
    color: #ddd9e4;
    background: #393846;
  }
  .terms .gain {
    color: #80e6af;
    background: #173b33;
  }
  .terms > span > span {
    display: block;
    text-transform: uppercase;
    letter-spacing: 1px;
    font-size: 0.64rem;
    margin-bottom: 3px;
  }
  @media (max-width: 365px) {
    .terms > span {
      font-size: 0.82rem;
      padding: 6px;
    }
  }
</style>
