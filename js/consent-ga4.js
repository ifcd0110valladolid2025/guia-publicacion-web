// La analítica opcional solo se carga tras aceptar en el alojamiento público.
(() => {
    const key = 'cookie_consent_choice';
    const banner = document.getElementById('cookie-banner');
    const settings = document.getElementById('cookie-settings');
    if (location.origin !== 'https://ifcd0110valladolid2025.github.io') return;
    if (settings) settings.hidden = false;
    let choice;
    try { choice = localStorage.getItem(key); } catch {}
    const id = 'G-DWB928WHXE';
    function apply(value) {
        choice = value;
        const enabled = value === 'accepted';
        window['ga-disable-' + id] = !enabled;
        if (enabled && !window.gtag) {
            window.dataLayer = window.dataLayer || [];
            window.gtag = function () { window.dataLayer.push(arguments); };
            window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
            window.gtag('js', new Date());
            window.gtag('config', id);
            const script = document.createElement('script');
            script.async = true;
            script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
            document.head.append(script);
        } else if (window.gtag) {
            window.gtag('consent','update',{analytics_storage: enabled ? 'granted' : 'denied'});
        }
        banner.hidden = Boolean(value);
    }
    function save(value) {
        try { localStorage.setItem(key, value); } catch {}
        apply(value);
        if (settings) settings.focus();
    }
    document.getElementById('cookie-accept').addEventListener('click', () => save('accepted'));
    document.getElementById('cookie-reject').addEventListener('click', () => save('rejected'));
    settings?.addEventListener('click', () => { banner.hidden = false; document.getElementById('cookie-reject').focus(); });
    apply(['accepted','rejected'].includes(choice) ? choice : null);
})();
