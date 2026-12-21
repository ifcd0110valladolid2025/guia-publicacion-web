const config = window.BOARD_CONFIG?.origins?.[location.origin];
const status = document.getElementById('boardStatus');
const fields = document.getElementById('boardFields');
const form = document.getElementById('boardForm');
let provider;
let busy = false;
const say = text => { status.textContent = text; };

async function jsonRequest(url, options = {}) {
  let response;
  try { response = await fetch(url, { ...options, signal: AbortSignal.timeout(12000) }); }
  catch { throw new Error('No se ha podido contactar con el servidor del tablón. Comprueba la conexión y, si sigue fallando, avísame.'); }
  let data;
  try { data = await response.json(); } catch { throw new Error('El servidor no ha devuelto la lista de datos esperada. Avísame para que revise la conexión del tablón.'); }
  if (!response.ok || data.error) throw new Error(data.error || 'No se ha podido completar la operación. Revisa la conexión y los permisos.');
  return data;
}

function phpProvider(c) {
  let token;
  return {
    async list() {
      const data = await jsonRequest(c.endpoint, { credentials: 'same-origin', cache: 'no-store' });
      token = data.csrf; return data.messages;
    },
    async insert(alias, message) {
      if (!token) await this.list();
      await jsonRequest(c.endpoint, { method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
        body: JSON.stringify({ alias, message }) });
    }
  };
}

function supabaseProvider(c) {
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(c.url) || !c.publicKey)
    throw new Error('Supabase no está configurado: el tablón remoto aún no está disponible para guardar mensajes.');
  if (c.publicKey.startsWith('sb_secret_')) throw new Error('La conexión del tablón necesita una revisión. Avísame si continúa el problema.');
  if (c.publicKey.split('.').length === 3) {
    try { if (JSON.parse(atob(c.publicKey.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role !== 'anon') throw 0; }
    catch { throw new Error('La conexión pública del tablón necesita una revisión. No introduzcas tú una clave técnica.'); }
  } else if (!c.publicKey.startsWith('sb_publishable_')) throw new Error('La conexión necesita una revisión antes de poder guardar mensajes.');
  let accessToken;
  let expires = 0;
  let captchaToken;
  if (c.captchaSiteKey) {
    document.getElementById('boardCodeGroup').hidden = false;
    const captcha = document.createElement('div');
    form.append(captcha);
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.onload = () => window.turnstile.render(captcha, { sitekey: c.captchaSiteKey,
      callback: t => { captchaToken = t; }, 'expired-callback': () => { captchaToken = undefined; } });
    script.onerror = () => say('No se ha cargado la comprobación para distinguir personas de programas automáticos (CAPTCHA). Comprueba tu conexión y consúltame si sigue sin aparecer.');
    document.head.append(script);
  }
  const headers = () => ({ apikey: c.publicKey, 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) });
  return {
    readOnly: !c.captchaSiteKey,
    async list() { return jsonRequest(`${c.url}/rest/v1/board_messages?select=id,alias,message,created_at&order=id.desc&limit=10`, { headers: { apikey: c.publicKey }, cache: 'no-store' }); },
    async insert(alias, message) {
      const code = document.getElementById('boardCode').value;
      if ([...code].length < 16 || new TextEncoder().encode(code).length > 72) throw new Error('Revisa el código de aula. Debe tener al menos 16 caracteres y ocupar como máximo 72 bytes.');
      if (!accessToken || Date.now() >= expires) {
        if (!captchaToken) throw new Error('Completa CAPTCHA antes de guardar.');
        let auth;
        try { auth = await jsonRequest(`${c.url}/auth/v1/signup`, { method: 'POST', headers: headers(), body: JSON.stringify({ data: {}, gotrue_meta_security: { captcha_token: captchaToken } }) }); }
        finally { captchaToken = undefined; window.turnstile?.reset(); }
        accessToken = auth.access_token; expires = Date.now() + (auth.expires_in - 60) * 1000;
        if (!accessToken) throw new Error('No se pudo abrir la sesión de práctica. Consúltame para revisar la conexión remota y la comprobación CAPTCHA.');
      }
      await jsonRequest(`${c.url}/rest/v1/rpc/post_board_message`, { method: 'POST', headers: headers(), body: JSON.stringify({ p_alias: alias, p_message: message, p_code: code }) });
    }
  };
}

function render(messages) {
  const list = document.getElementById('boardMessages'); list.replaceChildren();
  for (const m of messages) {
    const item = document.createElement('li'); item.className = 'list-group-item';
    const title = document.createElement('strong'); title.textContent = m.alias;
    const time = document.createElement('time'); time.dateTime = m.created_at;
    time.textContent = ' · ' + new Date(m.created_at).toLocaleString('es-ES');
    const body = document.createElement('p'); body.textContent = m.message;
    item.append(title, time, body); list.append(item);
  }
  if (!messages.length) { const item = document.createElement('li'); item.textContent = 'Esta base de datos todavía no contiene mensajes.'; list.append(item); }
}
async function refresh() {
  if (!provider || busy) return;
  busy = true; fields.disabled = true;
  try {
    render(await provider.list());
    const origin = config.provider === 'php' ? 'MySQL en WAMP.' : 'Supabase en Internet.';
    fields.disabled = Boolean(provider.readOnly);
    say('Lista actualizada. Datos leídos de ' + origin + (fields.disabled ? ' En este momento el tablón admite solo lectura.' : ' Puedes escribir un mensaje de práctica.'));
  }
  catch(e) { say('No se puede leer el tablón. ' + e.message); }
  finally { busy = false; }
}
form.addEventListener('submit', async e => {
  e.preventDefault(); if (!provider || provider.readOnly || busy) return;
  const alias = document.getElementById('boardAlias').value.trim();
  const message = document.getElementById('boardMessage').value.trim();
  if (!alias || !message || [...alias].length > 40 || [...message].length > 500) { say('Escribe un alias de 1 a 40 caracteres y un mensaje de 1 a 500.'); return; }
  busy = true; fields.disabled = true;
  try { await provider.insert(alias,message); document.getElementById('boardCode').value = ''; document.getElementById('boardMessage').value = ''; render(await provider.list()); say('Mensaje guardado y leído del servidor. Ya puedes buscarlo en la lista y probar a recargar la página.'); }
  catch(e) { say('No se ha confirmado el guardado. ' + e.message + ' Puedes actualizar para comprobarlo antes de reenviar.'); }
  finally { busy = false; fields.disabled = false; }
});
document.getElementById('boardRefresh').addEventListener('click', refresh);
try {
  if (!config) throw new Error('Esta dirección no tiene un tablón conectado. Si estás usando Live Server, puedes estudiar la guía, pero para guardar mensajes locales abre http://guia-publicacion-web/. Si esa dirección no funciona, consúltame.');
  document.getElementById('boardProvider').textContent = config.provider === 'php'
    ? 'Conexión seleccionada: MySQL · base local de WAMP.'
    : 'Conexión seleccionada: Supabase · base de datos en Internet.';
  if (config.provider === 'php') provider = phpProvider(config);
  else if (config.provider === 'supabase') {
    document.getElementById('boardPrivacy').hidden = false;
    document.getElementById('boardMessage').setAttribute('aria-describedby', 'boardPrivacy boardMessage-help');
    provider = supabaseProvider(config);
  }
  else throw new Error('Esta dirección tiene una conexión de tablón desconocida.');
  refresh();
} catch(e) { say(e.message); }
