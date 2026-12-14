import Icon from './Icons.jsx';

export default function LoginPage() {
  return (
    <main className="login-page section" id="login" aria-labelledby="login-title">
      <div className="login-card">
        <span className="eyebrow">Private admin</span>
        <h1 id="login-title">Admin sign in.</h1>
        <p className="login-lede">The admin dashboard uses Neon Auth for secure sessions. Your email and password are never stored in this repository.</p>
        <div className="login-notice"><Icon name="info" size={18} /><p>GitHub Pages hosts the interface only. Authentication and admin permissions are handled by Neon.</p></div>
        <div className="login-actions"><a className="button button-primary" href="/sarang.bg/admin/">Open admin sign in <Icon name="arrowUpRight" size={15} /></a><a className="button button-outline" href="#gallery">Back to the gallery</a></div>
        <p className="login-footnote">The public gallery remains readable without an account.</p>
      </div>
    </main>
  );
}
