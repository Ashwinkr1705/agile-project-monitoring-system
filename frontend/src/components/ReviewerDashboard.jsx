import TaskProgress from './TaskProgress.jsx';
import ReviewStatus from './ReviewStatus.jsx';
export default function ReviewerDashboard({ user, projects, tasks, reviews, summary, sprints, onCreateReview }) {
  return (<><h2>{user.role} dashboard - {user.name}</h2><p><small>Teachers/managers: view all projects/tasks/sprints and create reviews.</small></p>
    <section className="card"><h3>All projects ({projects.length})</h3><ul>{projects.map((p) => <li key={p.id}>{p.title} ({p.status}) <button onClick={() => onCreateReview(p.id, prompt('Review comment'), Number(prompt('Rating 1-5', '4')))}>Add review</button></li>)}</ul>
    <h3>Sprints ({sprints.length})</h3><ul>{sprints.map((s) => <li key={s.id}>{s.name} - {s.status}</li>)}</ul></section>
    <TaskProgress tasks={tasks} summary={summary} /><ReviewStatus reviews={reviews} summary={summary} /></>);
}
