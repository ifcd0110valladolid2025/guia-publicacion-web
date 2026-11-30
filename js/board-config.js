// Cada origen tiene una configuración explícita. No hay proveedor de reserva.
window.BOARD_CONFIG = {
  origins: {
    'http://guia-publicacion-web': { provider: 'php', endpoint: './api/messages.php' },
    'https://ifcd0110valladolid2025.github.io': {
      provider: 'supabase',
      url: 'https://bxzusrujgwfvzbvhcvmb.supabase.co',
      publicKey: 'sb_publishable_gGKcjYFuKBHWFO_X_K4b4Q_KDOjCIB3',
      captchaSiteKey: '0x4AAAAAAGaAUqX1l5FUzZNw'
    }
  }
};
