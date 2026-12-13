<svelte:head>
  <title>RUNE</title>
</svelte:head>

<main>
  <h1>RUNE</h1>
  <p>Jeu en cours de développement.</p>
</main>

<style>
  :global(body) {
    margin: 0;
    background: #141527;
    color: #f8eed8;
  }

  main {
    min-height: 100svh;
    display: grid;
    place-content: center;
    text-align: center;
  }

  h1 {
    margin: 0;
    font-size: clamp(3rem, 12vw, 6rem);
    letter-spacing: 0.18em;
    padding-left: 0.18em;
    color: #efc682;
  }
</style>
