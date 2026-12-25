// Runs before React. Only immutable, public catalog copy may appear early.
;(() => {
  const shell = document.querySelector('template[data-landing]')
  if (!shell) return
  try {
    const params = new URLSearchParams(location.search)
    if (location.pathname !== shell.dataset.landing || history.state?.panel ||
        window !== top || params.has('preview') || params.has('local') || params.has('discover') ||
        'bimketha.web.1.releases' in localStorage ||
        (location.pathname === '/' && Number(localStorage.getItem('bimketha.browser.lang')))) return
    const title = shell.content.querySelector('.landingHeading')
    const heading = document.createElement('h1')
    heading.append(...title.childNodes)
    title.replaceWith(heading)
    shell.replaceWith(shell.content)
  } catch {
    // A browser denying local storage cannot prove the default release is active.
  } finally {
    shell.remove()
  }
})()
