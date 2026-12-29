export const Loading = ({ label = 'Loading…' }) => (
  <div className="state" role="status"><div className="spinner" />{label}</div>
);

export const Empty = ({ title, hint, children }) => (
  <div className="state"><div className="big">📄</div><h3>{title}</h3><p>{hint}</p>{children}</div>
);

export const Failed = ({ error, retry }) => (
  <div className="state" role="alert"><h3>{error}</h3>{retry && <button onClick={retry}>Try again</button>}</div>
);
