'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';

const API_URL = 'http://localhost:3001/api';

export default function Home() {
  const router = useRouter();

  const [isOn, setIsOn] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [message, setMessage] = useState<{
    text: string;
    type: 'success' | 'error';
  } | null>(null);

  const glowRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const lampCapRef = useRef<SVGPathElement>(null);
  const lightRaysRef = useRef<SVGGElement>(null);
  const animationLockRef = useRef(false);

  const toggleLamp = useCallback(() => {
    if (animationLockRef.current) return;

    const next = !isOn;
    animationLockRef.current = true;
    setIsAnimating(true);
    setMessage(null);

    const tl = gsap.timeline({
      defaults: { ease: 'power2.out' },
      onComplete: () => {
        setIsOn(next);
        animationLockRef.current = false;
        setIsAnimating(false);
      },
    });

    if (next) {
      tl.to(document.body, { backgroundColor: '#1c1f24', duration: 0.38 }, 0)
        .to(glowRef.current, { opacity: 1, scale: 1.08, duration: 0.38 }, 0)
        .to(lampCapRef.current, { fill: '#fff8e7', duration: 0.3 }, 0)
        .to(lightRaysRef.current, { opacity: 0.6, duration: 0.3 }, 0.05)
        .set(formRef.current, { pointerEvents: 'all' }, 0.15)
        .add(() => formRef.current?.classList.add('active'), 0.15)
        .to(
          formRef.current,
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            ease: 'power3.out',
          },
          0.1
        );
    } else {
      tl.to(formRef.current, {
        opacity: 0,
        y: 30,
        duration: 0.42,
        ease: 'power2.in',
      })
        .add(() => {
          formRef.current?.classList.remove('active');
        })
        .set(formRef.current, { pointerEvents: 'none' })
        .to(document.body, { backgroundColor: '#121417', duration: 0.3 }, 0)
        .to(glowRef.current, { opacity: 0, scale: 1, duration: 0.4 }, 0)
        .to(lampCapRef.current, { fill: '#e8dcc8', duration: 0.3 }, 0)
        .to(lightRaysRef.current, { opacity: 0, duration: 0.2 }, 0.02);
    }
  }, [isOn]);

  const handleSubmit = useCallback(
  async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password || (mode === 'register' && !name)) return;

    setLoading(true);
    setMessage(null);

    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          mode === 'register'
            ? { name, email, password }
            : { email, password }
        ),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Ошибка запроса');
      }

      // ✅ сохраняем токен
      if (data.access_token) {
        localStorage.setItem('access_token', data.access_token);
      }

      // ✅ сохраняем email
      localStorage.setItem('user_email', email);

      // 🔥 ВОТ ЭТОГО НЕ ХВАТАЛО
      if (mode === 'register' && name) {
        localStorage.setItem('user_name', name);
      }

      setMessage({
        text:
          mode === 'login'
            ? '✓ Успешный вход!'
            : '✓ Регистрация завершена!',
        type: 'success',
      });

      setName('');
      setEmail('');
      setPassword('');

      setTimeout(() => {
        router.push('/dashboard');
      }, 800);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Что-то пошло не так';
      setMessage({ text: msg, type: 'error' });
    } finally {
      setLoading(false);
    }
  },
  [name, email, password, mode, router],
);

  useEffect(() => {
    document.body.style.backgroundColor = '#121417';

    const fromLogout = sessionStorage.getItem('from_logout');
    if (fromLogout) {
      sessionStorage.removeItem('from_logout');
      setTimeout(() => toggleLamp(), 400);
      return;
    }

    const token = localStorage.getItem('access_token');
    if (token) {
      router.push('/dashboard');
    }
  }, [router, toggleLamp]);

  return (
    <main className="login-lamp-page">


      <div className="page-layout vertical-layout">
        <div className="lamp-panel">
          <div className="lamp-container">
            <div ref={glowRef} className="lamp-glow" />

            <svg
              className="lamp-svg"
              viewBox="0 0 160 200"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <g ref={lightRaysRef} opacity="0">
                <polygon points="40,95 120,95 140,200 20,200" fill="url(#lightGrad)" />
                <defs>
                  <linearGradient
                    id="lightGrad"
                    x1="80"
                    y1="95"
                    x2="80"
                    y2="200"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="rgba(255,220,150,0.3)" />
                    <stop offset="100%" stopColor="rgba(255,220,150,0)" />
                  </linearGradient>
                </defs>
              </g>

              <rect x="72" y="0" width="16" height="12" rx="3" fill="#666" />
              <line x1="80" y1="12" x2="80" y2="55" stroke="#555" strokeWidth="2" />

              <path
                ref={lampCapRef}
                d="M30 85 C30 60, 50 50, 80 50 C110 50, 130 60, 130 85 L130 95 L30 95 Z"
                fill="#e8dcc8"
              />
              <path
                d="M35 90 C35 70, 52 58, 80 58 C108 58, 125 70, 125 90"
                fill="none"
                stroke="#c9bda6"
                strokeWidth="1"
                opacity="0.5"
              />

              <ellipse cx="80" cy="100" rx="12" ry="8" fill={isOn ? '#fff3d4' : '#888'} />
              <rect x="65" y="93" width="30" height="4" rx="2" fill="#a09080" />
            </svg>

            <button
              className={`pull-cord ${isAnimating ? 'disabled-cord' : ''}`}
              type="button"
              onClick={toggleLamp}
              aria-label="Toggle lamp"
              disabled={isAnimating}
            />
            <span className="lamp-hint">
              Потяни за шнурок
            </span>
          </div>
        </div>

        <section className="auth-panel">
          <div ref={formRef} className="auth-form-wrapper">
            <div className="auth-form">
              <div className="auth-tabs">
                <button
                  type="button"
                  className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setMode('login');
                    setMessage(null);
                  }}
                >
                  Вход
                </button>

                <button
                  type="button"
                  className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setMode('register');
                    setMessage(null);
                  }}
                >
                  Регистрация
                </button>
              </div>

              <form onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()}>
                {mode === 'register' && (
                  <div className="form-group">
                    <label htmlFor="name-input">Имя</label>
                    <input
                      id="name-input"
                      type="text"
                      placeholder="Введите имя"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      minLength={2}
                      maxLength={100}
                    />
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="email-input">Email</label>
                  <input
                    id="email-input"
                    type="email"
                    placeholder="Введите email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="password-input">Пароль</label>
                  <input
                    id="password-input"
                    type="password"
                    placeholder="Введите пароль"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    minLength={6}
                  />
                </div>

                <button id="submit-btn" type="submit" className="submit-btn" disabled={loading}>
                  {loading ? '...' : mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
                </button>
              </form>

              {message && <div className={`auth-message ${message.type}`}>{message.text}</div>}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}