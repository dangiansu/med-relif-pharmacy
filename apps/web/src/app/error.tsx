"use client";
export default function Error({ reset }: { reset: () => void }) {
  return (
    <div className="container section">
      <div className="empty card">
        <h4>Something went wrong</h4>
        <p>Please try again in a moment.</p>
        <button className="btn btn-primary" onClick={reset}>Try again</button>
      </div>
    </div>
  );
}
