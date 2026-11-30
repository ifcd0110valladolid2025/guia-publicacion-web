(() => {
    const source = document.getElementById('fuente');
    const status = document.getElementById('consulta');
    const results = document.getElementById('resultados');
    const retry = document.getElementById('reintentar');
    const view = document.body.dataset.vista;
    const cloud = window.BOARD_CONFIG?.origins?.[location.origin];
    const localApi = {
        'http://guia-publicacion-web': '../api/taller.php',
        'http://taller-bicis.test': 'api/taller.php'
    }[location.origin];
    const remote = cloud?.provider === 'supabase';
    const provider = remote ? 'Supabase · base de datos en Internet' : localApi ? 'MySQL · base local de WAMP' : '';
    const money = new Intl.NumberFormat('es-ES', {style:'currency',currency:'EUR'});
    const select = document.getElementById('categoria');
    const search = document.getElementById('buscar');
    let rows = [];
    function el(tag, text) {
        const node = document.createElement(tag);
        node.textContent = text;
        return node;
    }
    function normalize(text) {
        return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    }
    async function query(resource, slug) {
        let url;
        const headers = {Accept:'application/json'};
        if (localApi) {
            url = new URL(localApi, location.href);
            url.searchParams.set('recurso', resource);
            if (slug) url.searchParams.set('slug', slug);
        } else if (remote) {
            if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cloud.url) || !cloud.publicKey)
                throw new Error('La conexión pública del taller aún no está disponible.');
            url = new URL('/rest/v1/taller_' + resource, cloud.url);
            const timetable = resource === 'horarios';
            url.searchParams.set('select', timetable ? 'dia,nombre,apertura,cierre' : 'slug,nombre,categoria,descripcion,precio_centimos,minutos');
            url.searchParams.set('order', timetable ? 'dia.asc' : 'nombre.asc');
            if (slug) url.searchParams.set('slug', 'eq.' + slug);
            headers.apikey = cloud.publicKey;
        } else {
            throw new Error('Abre el taller desde GitHub Pages o desde http://taller-bicis.test/ después de completar el montaje local.');
        }
        const response = await fetch(url, {headers,cache:'no-store',signal:AbortSignal.timeout(10000)});
        const data = await response.json();
        if (!response.ok) throw new Error(localApi && typeof data.error==='string' ? data.error : 'El servidor no ha podido responder a esta consulta.');
        if (localApi && data.origen !== 'mysql') throw new Error('La respuesta local no identifica su base de datos.');
        const values = localApi ? data.filas : data;
        if (!Array.isArray(values)) throw new Error('La respuesta no contiene los registros esperados.');
        return values;
    }
    function renderServices() {
        const term = normalize(search.value.trim());
        const matches = rows.filter(row => (!select.value || row.categoria === select.value) && normalize(row.nombre+' '+row.descripcion).includes(term));
        results.replaceChildren();
        for (const row of matches) {
            const item = document.createElement('article');
            const heading = document.createElement('h2');
            const link = el('a',row.nombre);
            link.href = 'ficha.html?servicio='+encodeURIComponent(row.slug);
            heading.append(link);
            item.append(el('small',row.categoria),heading,el('p',row.descripcion),el('strong',money.format(row.precio_centimos/100)+' · '+row.minutos+' min'));
            results.append(item);
        }
        status.textContent = matches.length ? 'Servicios encontrados: '+matches.length+'.' : 'Ningún servicio coincide. Borra la búsqueda o elige Todas las categorías.';
    }
    function details(row) {
        results.replaceChildren();
        if (!row) { status.textContent='No se ha encontrado ese servicio. Vuelve al catálogo para elegir uno.'; return; }
        document.getElementById('titulo').textContent=row.nombre;
        document.title=row.nombre+' · Taller del barrio';
        const list=document.createElement('dl');
        for (const [term,value] of [['Familia',row.categoria],['Precio orientativo',money.format(row.precio_centimos/100)],['Tiempo de trabajo',row.minutos+' minutos']]) {
            list.append(el('dt',term),el('dd',value));
        }
        results.append(el('p',row.descripcion),list);
        status.textContent='Ficha leída de la base de datos.';
    }
    function hours(values) {
        results.replaceChildren();
        if (!values.length) { status.textContent='El taller todavía no tiene horarios registrados.'; return; }
        const table=document.createElement('table');
        table.append(el('caption','Apertura semanal del taller'));
        const row=table.createTHead().insertRow();
        for (const label of ['Día','Horario']) { const th=el('th',label); th.scope='col'; row.append(th); }
        const body=table.createTBody();
        for (const day of values) {
            const tr=body.insertRow();
            const name=el('th',day.nombre); name.scope='row';
            tr.append(name,el('td',day.apertura && day.cierre ? day.apertura.slice(0,5)+' a '+day.cierre.slice(0,5) : 'Cerrado'));
        }
        results.append(table);
        status.textContent='Horario leído de la base de datos.';
    }
    async function load() {
        retry.hidden=true;
        source.textContent=provider ? 'Conexión seleccionada: '+provider+'.' : 'Origen de los datos por determinar.';
        status.textContent='Consultando el taller…';
        try {
            const slug=new URLSearchParams(location.search).get('servicio');
            if (view==='ficha' && !/^[a-z0-9-]{1,60}$/.test(slug||'')) { details(null); return; }
            rows=await query(view==='horario'?'horarios':'servicios',view==='ficha'?slug:null);
            source.textContent='Datos leídos de '+provider+'.';
            if(view==='horario') hours(rows);
            else if(view==='ficha') details(rows[0]);
            else if(view==='servicios') {
                for(const group of [...new Set(rows.map(r=>r.categoria))].sort()) select.add(new Option(group,group));
                search.disabled=select.disabled=false;
                renderServices();
            } else {
                status.textContent=rows.length+' servicios en el catálogo.';
                const featured=rows.find(r=>r.slug==='ajuste-frenos') || rows[0];
                if(featured) {
                    const link=el('a','Ver '+featured.nombre.toLowerCase());
                    link.href='ficha.html?servicio='+encodeURIComponent(featured.slug);
                    results.replaceChildren(el('p',featured.nombre+' · '+money.format(featured.precio_centimos/100)),link);
                }
            }
        } catch(error) {
            status.textContent=(error instanceof TypeError || error.name==='TimeoutError' || error instanceof SyntaxError)
                ? 'No se pudo leer la base de datos. Comprueba la conexión y vuelve a intentarlo.' : error.message;
            results.replaceChildren();
            retry.hidden=false;
        }
    }
    search?.addEventListener('input',renderServices);
    select?.addEventListener('change',renderServices);
    retry.addEventListener('click',load);
    load();
})();

