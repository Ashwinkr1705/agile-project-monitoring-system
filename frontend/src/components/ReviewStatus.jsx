export default function ReviewStatus({ reviews, summary }) {
  const by = summary?.reviews?.byStatus || {};
  return (<section className="card"><h3>Review status</h3>
    <p>{Object.entries(by).map(([k, v]) => `${k}: ${v}`).join(' | ') || 'No reviews yet'}</p>
    <ul>{reviews.map((r) => <li key={r.id}>[{r.status}] rating {r.rating ?? '-'} - {r.comment}</li>)}</ul></section>);
}
