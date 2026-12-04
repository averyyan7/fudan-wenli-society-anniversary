
    const introQuery = new URLSearchParams(location.search);
    if (introQuery.has('handoff') && window.parent !== window) {
      document.documentElement.classList.add('arriving');
    }
    const skipIntroOnce = sessionStorage.getItem('skipIntroOnce') === '1';
    if (skipIntroOnce) sessionStorage.removeItem('skipIntroOnce');
    if (!skipIntroOnce && !introQuery.has('skipIntro')) location.replace('./intro.html');
  