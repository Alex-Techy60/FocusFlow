import React, { useEffect, useRef, useState } from 'react';

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

function loadGoogleScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve();
      return;
    }
    const existing = document.querySelector(`script[src="${GIS_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script.')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Sign-In script.'));
    document.head.appendChild(script);
  });
}

export function GoogleSignInButton({ onCredential, onError, disabled = false }) {
  const containerRef = useRef(null);
  const [ready, setReady] = useState(false);
  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

  useEffect(() => {
    if (!clientId) return;
    let active = true;

    loadGoogleScript()
      .then(() => {
        if (!active || !containerRef.current || !window.google?.accounts?.id) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (response?.credential) {
              onCredential(response.credential);
            } else {
              onError?.('Google Sign-In did not return a valid credential.');
            }
          },
        });
        containerRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(containerRef.current, {
          theme: 'outline',
          size: 'large',
          type: 'standard',
          shape: 'rectangular',
          text: 'continue_with',
          width: 368,
        });
        setReady(true);
      })
      .catch((err) => {
        if (active) onError?.(err.message);
      });

    return () => {
      active = false;
    };
  }, [clientId, onCredential, onError]);

  if (!clientId) {
    return (
      <div className="google-not-configured">
        Set <code>VITE_GOOGLE_CLIENT_ID</code> in <code>client/.env</code> to enable Google Sign-In.
      </div>
    );
  }

  return (
    <div
      className={`google-btn-wrap ${disabled ? 'google-btn-disabled' : ''}`}
      aria-busy={!ready}
    >
      <div ref={containerRef} />
    </div>
  );
}
