// Modern Gutenberg auto refresh toggle button
(function() {
    const { ajaxurl, nonce, postId } = glarSettings;

    function createButton() {
        if (document.getElementById('glar-button')) return;

        const btn = document.createElement('button');
        btn.id = 'glar-button';
        btn.textContent = '🔄 Live Refresh OFF';
        Object.assign(btn.style, {
            position: 'fixed',
            top: '18px',
            right: '18%',
            zIndex: 9999,
            padding: '5px 10px', // La couleur sera définie dans updateButtonState
            color: '#fff',
            border: 'none',
            borderRadius: '3px',
            cursor: 'pointer'
        });
        btn.addEventListener('click', toggleMonitoring);
        document.body.appendChild(btn);
        updateButtonState(); // Définir l'état initial au chargement via AJAX
    }

    async function updateButtonState() {
        const btn = document.getElementById('glar-button');
        if (!btn) return;

        try {
            const formData = new URLSearchParams({ action: 'auto_refresh', nonce, postId });
            const res = await fetch(ajaxurl, { method: 'POST', body: formData });
            const data = await res.json();
            btn.textContent = data.monitoring ? '🔄 Live Refresh ON' : '🔄 Live Refresh OFF';
            btn.style.background = data.monitoring ? '#0a0' : '#aaa';
        } catch (e) {
            console.error('[GLAR] Could not get button state', e);
            btn.textContent = 'Error';
            btn.style.background = '#d00';
        }
    }

    async function toggleMonitoring() {
        try {
            const formData = new URLSearchParams({ action: 'auto_refresh', nonce, postId, toggle_monitoring: 'true' });
            await fetch(ajaxurl, { method: 'POST', body: formData });
            await updateButtonState(); // Mettre à jour le bouton avec le nouvel état
        } catch (e) {
            console.error('[GLAR] Could not toggle monitoring', e);
        }
    }

    document.addEventListener('DOMContentLoaded', createButton);
})();
