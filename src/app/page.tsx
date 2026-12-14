'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithGoogleCredential, signInWithGoogle } from '@/lib/firebase';
import { useAuthContext } from '@/components/AuthProvider';

const GOOGLE_CLIENT_ID = '84030323173-bb027pkt8720v3019dmklcbt6i7kiclk.apps.googleusercontent.com';

function isInAppBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  return /fban|fbav|instagram|whatsapp|line|wechat|twitter/i.test(navigator.userAgent);
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: Record<string, unknown>) => void;
          renderButton: (element: HTMLElement, config: Record<string, unknown>) => void;
        };
      };
    };
  }
}

export default function LoginPage() {
  const { user, loading, family, familyLoading } = useAuthContext();
  const router = useRouter();
  const buttonRef = useRef<HTMLDivElement>(null);
  const [gisLoaded, setGisLoaded] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  // Check for credential cookie from GIS redirect flow (in-app browsers)
  useEffect(() => {
    const match = document.cookie.match(/(?:^|;\s*)__gis_credential=([^;]+)/);
    if (match) {
      const credential = decodeURIComponent(match[1]);
      document.cookie = '__gis_credential=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; secure; samesite=lax';
      setSigningIn(true);
      signInWithGoogleCredential(credential).catch((err) => {
        console.error('GIS redirect sign-in error:', err);
        setSigningIn(false);
      });
    }
  }, []);

  useEffect(() => {
    if (!loading && user && !familyLoading) {
      if (family) {
        router.replace('/dashboard');
      }
    }
  }, [user, loading, family, familyLoading, router]);

  const handleGisResponse = useCallback(async (response: { credential: string }) => {
    setSigningIn(true);
    try {
      await signInWithGoogleCredential(response.credential);
    } catch (err) {
      console.error('GIS sign-in error:', err);
      setSigningIn(false);
    }
  }, []);

  useEffect(() => {
    if (loading || user) return;

    const inApp = isInAppBrowser();

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => {
      if (!window.google || !buttonRef.current) return;

      const config: Record<string, unknown> = {
        client_id: GOOGLE_CLIENT_ID,
        itp_support: true,
      };

      if (inApp) {
        config.ux_mode = 'redirect';
        config.login_uri = window.location.origin + '/api/auth/google-callback';
      } else {
        config.ux_mode = 'popup';
        config.callback = handleGisResponse;
      }

      window.google.accounts.id.initialize(config);
      window.google.accounts.id.renderButton(buttonRef.current, {
        type: 'standard',
        theme: 'filled_black',
        size: 'large',
        text: 'signin_with',
        shape: 'pill',
        width: 350,
        logo_alignment: 'left',
      });
      setGisLoaded(true);
    };
    script.onerror = () => setGisLoaded(false);
    document.head.appendChild(script);

    return () => {
      if (script.parentNode) script.parentNode.removeChild(script);
    };
  }, [loading, user, handleGisResponse]);

  if (loading || familyLoading) {
    return (
      <div className="min-h-screen bg-dark-950 flex items-center justify-center">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  if (user && !family) {
    const FamilySetup = require('@/components/FamilySetup').default;
    return <FamilySetup />;
  }

  return (
    <div className="min-h-screen bg-dark-950 flex items-center justify-center p-6">
      <div className="w-full max-w-sm text-center space-y-8">
        <div>
          <h1 className="text-4xl font-bold text-gray-100">baby steps.</h1>
          <p className="text-gray-500 mt-2">track feeds, poops & diaper changes</p>
        </div>

        {signingIn ? (
          <div className="text-gray-400 py-3">Signing in...</div>
        ) : (
          <>
            <div ref={buttonRef} className="flex justify-center min-h-[44px]" />

            {!gisLoaded && (
              <button
                onClick={async () => {
                  setSigningIn(true);
                  try {
                    await signInWithGoogle();
                  } catch (err) {
                    console.error('Sign in error:', err);
                  } finally {
                    setSigningIn(false);
                  }
                }}
                className="w-full py-3 rounded-xl bg-dark-800 text-gray-200 font-medium border border-dark-700 hover:bg-dark-700 transition-colors flex items-center justify-center gap-3 shadow-sm"
              >
                <svg width="18" height="18" viewBox="0 0 18 18">
                  <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
                  <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z"/>
                  <path fill="#FBBC05" d="M3.964 10.71c-.18-.54-.282-1.117-.282-1.71s.102-1.17.282-1.71V4.958H.957C.347 6.173 0 7.548 0 9s.348 2.827.957 4.042l3.007-2.332z"/>
                  <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/>
                </svg>
                Sign in with Google
              </button>
            )}
          </>
        )}

        <p className="text-xs text-gray-600">
          Both parents sign in and share a family code to sync data
        </p>
      </div>
    </div>
  );
}
