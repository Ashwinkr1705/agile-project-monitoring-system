import TaskProgress from './TaskProgress.jsx';
import ReviewStatus from './ReviewStatus.jsx';
export default function MemberDashboard({ user, projects, tasks, reviews, summary, onCreateProject, onCreateTask, onUpdateTask }) {
  return (<><h2>{user.role} dashboard - {user.name}</h2><p><small>Students/employees: manage your own projects and tasks, track progress, see reviews about you.</small></p>
    <section className="card"><h3>My projects</h3><ul>{projects.map((p) => <li key={p.id}>{p.title} ({p.status})</li>)}</ul>
    <button onClick={() => onCreateProject(prompt('Project title'))}>+ Project</button>
    <button onClick={() => projects[0] && onCreateTask(projects[0].id, prompt('Task title'))}>+ Task in first project</button></section>
    <TaskProgress tasks={tasks} summary={summary} />
    <section className="card"><h3>Update task status</h3>{tasks.map((t) => <div key={t.id}>{t.title} <select value={t.status} onChange={(e) => onUpdateTask(t.id, e.target.value)}><option>todo</option><option>in_progress</option><option>review</option><option>done</option></select></div>)}</section>
    <ReviewStatus reviews={reviews} summary={summary} /></>);
}
