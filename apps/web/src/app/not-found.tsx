import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container section">
      <div className="empty card">
        <div className="empty-icon" style={{ fontSize: 34 }}>🔍</div>
        <h4>Page not found</h4>
        <p>This product may no longer be listed. Browse our current products or ask us on WhatsApp.</p>
        <Link href="/products" className="btn btn-primary">Browse products</Link>
      </div>
    </div>
  );
}
