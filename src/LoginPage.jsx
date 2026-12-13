import { useState } from 'react';
import Icon from './Icons.jsx';

export default function LoginPage() {
  const configured = Boolean(import.meta.env.VITE_LOGIN_EMAIL && import.meta.env.VITE_LOGIN_PASSWORD);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [signedIn, setSignedIn] = useState(() => sessionStorage.getItem('sarang-bg-signed-in') === '1');

  const submit = (event) => {
    event.preventDefault();
    setError('');
    if (!configured) {
      setError('Sign-in is not configured on this public build. Use the local setup in the README.');
      return;
    }
    if (email === import.meta.env.VITE_LOGIN_EMAIL && password === import.meta.env.VITE_LOGIN_PASSWORD) {
      sessionStorage.setItem('sarang-bg-signed-in', '1');
      setSignedIn(true);
      return;
    }
    setError('Those details do not match. Check the email and password and try again.');
  };
  const signOut = () => {
    sessionStorage.removeItem('sarang-bg-signed-in');
    setSignedIn(false);
    setPassword('');
  };

  return (
    <main className="login-page section" id="login" aria-labelledby="login-title">
      <div className="login-card">
        <span className="eyebrow">Private access</span>
        <h1 id="login-title">{signedIn ? 'You’re signed in.' : 'Welcome back.'}</h1>
        {signedIn ? <>
          <p className="login-lede">This private session lasts only for this tab. No password is stored.</p>
          <div className="login-success"><Icon name="check" size={20} /><span>Local sign-in confirmed.</span></div>
          <div className="login-actions"><a className="button button-primary" href="#gallery">Open the gallery <Icon name="arrowUpRight" size={15} /></a><button type="button" className="button button-outline" onClick={signOut}>Sign out</button></div>
        </> : <>
          <p className="login-lede">Sign in with the credentials configured for this local build.</p>
          {!configured && <div className="login-notice"><Icon name="info" size={18} /><p>This public build has no credentials configured. That is intentional. Set up a local environment to use sign-in; never put a real password in a public Pages build.</p></div>}
          <form className="login-form" onSubmit={submit}>
            <label><span>Email</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required placeholder="you@example.com" /></label>
            <label><span>Password</span><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required placeholder="Your local password" /></label>
            {error && <p className="login-error" role="alert">{error}</p>}
            <button type="submit" className="button button-primary">Sign in <Icon name="arrowRight" size={15} /></button>
          </form>
          <p className="login-footnote">This is a local sign-in gate, not server-side authentication. Environment values are included in a build, so use them only on your own computer.</p>
        </>}
        <a className="text-button login-back" href="#gallery"><Icon name="arrowLeft" size={14} /> Back to the gallery</a>
      </div>
    </main>
  );
}
