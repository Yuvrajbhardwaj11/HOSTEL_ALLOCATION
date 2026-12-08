import React, { useState } from 'react';
import { dashboardAPI } from '../utils/api';

export default function AllocationBrief() {
  const [brief, setBrief] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function generate() {
    setLoading(true);
    setBrief(null);
    setError('');
    try {
      const { data } = await dashboardAPI.getAllocationBrief();
      setBrief(data);
    } catch {
      setError('Could not load the allocation briefing. Try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card" style={{ marginBottom: 20 }}>
      <div className="card-header">
        <h2 className="card-title">Allocation briefing</h2>
        <button type="button" className="btn btn-primary" onClick={generate} disabled={loading}>
          {loading ? 'Preparing…' : 'Generate briefing'}
        </button>
      </div>
      <div aria-live="polite" style={{ padding: '0 16px 16px' }}>
        {error && <p role="alert">{error}</p>}
        {!brief && !error && <p>See current demand, open beds, and the next check for wardens.</p>}
        {brief && (
          <>
            <p><strong>{brief.facts.pending}</strong> pending · <strong>{brief.facts.waitlisted}</strong> waitlisted · <strong>{brief.facts.openBeds}</strong> open beds</p>
            <p>{brief.mode === 'ai' ? 'AI draft' : 'Capacity snapshot'}</p>
            <p style={{ whiteSpace: 'pre-wrap' }}>{brief.text}</p>
          </>
        )}
      </div>
    </section>
  );
}
