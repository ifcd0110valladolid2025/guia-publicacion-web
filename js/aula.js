(() => {
  const search = document.getElementById('glossarySearch');
  const entries = [...document.querySelectorAll('.glossary-entry')];
  const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function filter() {
    const query = normalize(search.value.trim());
    let count = 0;
    for (const entry of entries) { entry.hidden = !normalize(entry.textContent).includes(query); if (!entry.hidden) count++; }
    document.getElementById('glossaryStatus').textContent = `${count} términos disponibles${query ? ' para esta búsqueda' : ''}.`;
  }
  search.addEventListener('input', filter);
  filter();

  if (location.hash.startsWith('#glosario-')) document.getElementById(location.hash.slice(1))?.focus();
})();
