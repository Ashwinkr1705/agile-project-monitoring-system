import { useEffect, useState, useCallback } from 'react';
import { api, setToken } from './api.js';
import LoginForm from './components/LoginForm.jsx';
import MemberDashboard from './components/MemberDashboard.jsx';
import ReviewerDashboard from './components/ReviewerDashboard.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [data, setData] = useState({ projects: [], tasks: [], reviews: [], sprints: [], summary: null });
  const load = useCallback(async () => {
    const [p, t, r, s, sum] = await Promise.all([api.projects(), api.tasks(), api.reviews(), api.sprints(), api.summary()]);
    setData({ projects: p.projects, tasks: t.tasks, reviews: r.reviews, sprints: s.sprints, summary: sum });
  }, []);
  useEffect(() => { api.me().then(async ({ user }) => { setUser(user); await load(); }).catch(() => {}); }, [load]);
  const onLogin = async (email, password) => { const { user, token } = await api.login(email, password); setToken(token); setUser(user); await load(); };
  const logout = () => { setToken(''); setUser(null); };
  const wrap = (fn) => async (...a) => { if (a[0]) { await fn(...a); await load(); } };
  if (!user) return <main><h1>Agile Project Monitoring and Review Management</h1><LoginForm onLogin={onLogin} /></main>;
  const reviewer = user.role === 'teacher' || user.role === 'manager';
  return (<main><h1>Agile Project Monitoring</h1><button onClick={logout}>Logout ({user.email})</button>
    {reviewer
      ? <ReviewerDashboard user={user} {...data} onCreateReview={wrap(api.createReview)} />
      : <MemberDashboard user={user} {...data} onCreateProject={wrap((t) => api.createProject(t, ''))} onCreateTask={wrap(api.createTask)} onUpdateTask={wrap(api.updateTask)} />}
  </main>);
}
