export default function TaskProgress({ tasks, summary }) {
  const pct = summary?.tasks?.progressPercent ?? 0;
  return (<section className="card"><h3>Task progress: {pct}% ({summary?.tasks?.done ?? 0}/{summary?.tasks?.total ?? 0} done)</h3>
    <div className="bar"><div style={{ width: `${pct}%` }} /></div>
    <ul>{tasks.map((t) => <li key={t.id}>{t.title} - <b>{t.status}</b></li>)}</ul></section>);
}
