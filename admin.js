// Modern Gutenberg auto refresh toggle button
(function() {
    const { ajaxurl, nonce, postId } = glarSettings;
    let monitoring = false;
    let intervalId = null;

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
            padding: '5px 10px',
            background: '#0a0',
            color: '#fff',
            border: 'none',
            borderRadius: '3px',
            cursor: 'pointer'
        });
        btn.addEventListener('click', toggleMonitoring);
        document.body.appendChild(btn);
    }

    async function checkPost() {
        try {
            const formData = new URLSearchParams({ action: 'auto_refresh', nonce, postId });
            const res = await fetch(ajaxurl, { method: 'POST', body: formData });
            const data = await res.json();

            if (!window.glarLastModified) window.glarLastModified = data.postModifiedTime;
            if (data.postModifiedTime !== window.glarLastModified) {
                console.log('[GLAR] Detected save → reloading page');
                window.location.reload();
            }
        } catch (e) {
            console.error('[GLAR] error', e);
        }
    }

    function toggleMonitoring() {
        monitoring = !monitoring;
        const btn = document.getElementById('glar-button');
        btn.textContent = monitoring ? '🔄 Live Refresh ON' : '🔄 Live Refresh OFF';

        if (monitoring) {
            intervalId = setInterval(checkPost, 1500);
        } else {
            clearInterval(intervalId);
        }
    }

    document.addEventListener('DOMContentLoaded', createButton);
})();
