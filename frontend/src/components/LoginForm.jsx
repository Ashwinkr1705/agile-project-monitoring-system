import { useState } from 'react';
export default function LoginForm({ onLogin }) {
  const [email, setEmail] = useState('student@demo.local');
  const [password, setPassword] = useState('student123');
  const [error, setError] = useState('');
  const submit = async (e) => { e.preventDefault(); try { await onLogin(email, password); } catch (err) { setError(err.message); } };
  return (<form className="card" onSubmit={submit}><h2>Login</h2>{error && <p>{error}</p>}
    <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" />
    <button type="submit">Login</button>
    <p><small>Demo only: student@demo.local / student123 &nbsp;|&nbsp; teacher@demo.local / teacher123<br/>employee@demo.local / employee123 &nbsp;|&nbsp; manager@demo.local / manager123</small></p></form>);
}
