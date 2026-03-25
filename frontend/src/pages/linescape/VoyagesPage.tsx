import React, { useState } from 'react';
import { linescapeApi } from '../../api/linescape';
import '../../styles.css';

const CARRIER_KIND_OPTS = ['deepsea', 'shortsea', 'feeder', 'roro', 'nvocc'];

function VoyagesPage() {
  const [vesselImo, setVesselImo]       = useState('');
  const [voyage, setVoyage]             = useState('');
  const [carrierScac, setCarrierScac]   = useState('');
  const [startPortCode, setStartPort]   = useState('');
  const [endPortCode, setEndPort]       = useState('');
  const [startDateGte, setStartDate]    = useState('');
  const [carrierKind, setCarrierKind]   = useState('');

  const [results, setResults] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null);
    try {
      const data = await linescapeApi.voyages({
        vessel_imo: vesselImo || undefined,
        voyage: voyage || undefined,
        carrier_scac: carrierScac || undefined,
        start_port_code: startPortCode || undefined,
        end_port_code: endPortCode || undefined,
        'start_date.gte': startDateGte || undefined,
        carrier_kinds: carrierKind || undefined,
        sort: 'start_date',
        limit: 100,
      });
      setResults(data.items ?? []); setSummary(data.summary);
    } catch (err: any) {
      setError(err?.response?.data?.detail ?? 'Request failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Voyage Schedules</h2>
          <p className="page-subtitle">Search full voyage schedules from the Linescape API.</p>
        </div>
        {summary && <span className="badge badge-blue" style={{ fontSize: 13, padding: '6px 14px' }}>{summary.count} voyages</span>}
      </div>

      <form onSubmit={handleSearch} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '20px 24px', marginBottom: 24 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, marginBottom: 14 }}>
          <div className="field" style={{ margin: 0 }}>
            <label>Vessel IMO</label>
            <input className="field-input" placeholder="e.g. 9811000" value={vesselImo} onChange={e => setVesselImo(e.target.value)} />
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label>Voyage Number</label>
            <input className="field-input" placeholder="e.g. 0123E" value={voyage} onChange={e => setVoyage(e.target.value)} />
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label>Carrier SCAC</label>
            <input className="field-input" placeholder="e.g. MSCU" value={carrierScac} onChange={e => setCarrierScac(e.target.value.toUpperCase())} />
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label>Start Port (LOCODE)</label>
            <input className="field-input" placeholder="e.g. SGSIN" value={startPortCode} onChange={e => setStartPort(e.target.value.toUpperCase())} />
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label>End Port (LOCODE)</label>
            <input className="field-input" placeholder="e.g. NLRTM" value={endPortCode} onChange={e => setEndPort(e.target.value.toUpperCase())} />
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label>Start Date From</label>
            <input className="field-input" type="date" value={startDateGte} onChange={e => setStartDate(e.target.value)} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-end' }}>
          <div className="field" style={{ margin: 0 }}>
            <label>Carrier Kind</label>
            <select className="field-select" style={{ width: 160 }} value={carrierKind} onChange={e => setCarrierKind(e.target.value)}>
              <option value="">All</option>
              {CARRIER_KIND_OPTS.map(k => <option key={k} value={k}>{k.charAt(0).toUpperCase() + k.slice(1)}</option>)}
            </select>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginLeft: 'auto' }} disabled={loading}>
            {loading ? 'Loading…' : '🔍 Search Voyages'}
          </button>
        </div>
      </form>

      {error && <div style={{ background: '#fee2e2', color: '#991b1b', padding: '12px 16px', borderRadius: 8, marginBottom: 16 }}>⚠️ {error}</div>}

      {results.length > 0 && (
        <div className="table-wrapper">
          <table className="data-table">
            <thead><tr>
              <th>Voyage</th><th>Vessel</th><th>Carrier</th><th>Route</th>
              <th>Start Port</th><th>Start Date</th><th>End Port</th><th>End Date</th>
            </tr></thead>
            <tbody>
              {results.map((v, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 700 }}>{v.voyage}</td>
                  <td>{v.vessel?.name} <span style={{ color: '#94a3b8', fontSize: 11 }}>IMO {v.vessel?.imo}</span></td>
                  <td>{v.carrier?.name} <span style={{ color: '#94a3b8', fontSize: 11 }}>({v.carrier?.scac})</span></td>
                  <td>{v.route?.name ?? '—'}</td>
                  <td>{v.start_port?.name} <span style={{ color: '#94a3b8', fontSize: 11 }}>({v.start_port?.code})</span></td>
                  <td style={{ color: '#2563eb', fontWeight: 600 }}>{v.start_date ?? '—'}</td>
                  <td>{v.end_port?.name} <span style={{ color: '#94a3b8', fontSize: 11 }}>({v.end_port?.code})</span></td>
                  <td style={{ color: '#2563eb', fontWeight: 600 }}>{v.end_date ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && results.length === 0 && summary && (
        <div className="table-empty"><span className="table-empty-icon">🗺️</span>No voyages found. Try adjusting your filters.</div>
      )}
    </div>
  );
}

export default VoyagesPage;
