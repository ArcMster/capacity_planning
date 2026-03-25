import React, { useState } from 'react';
import { linescapeApi } from '../../api/linescape';
import '../../styles.css';

function VesselTrackerPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [imoFilter, setImoFilter]   = useState('');
  const [vessels, setVessels]       = useState<any[]>([]);
  const [portcalls, setPortcalls]   = useState<any[]>([]);
  const [tracking, setTracking]     = useState<any[]>([]);
  const [activeTab, setActiveTab]   = useState<'vessels'|'portcalls'|'tracking'>('vessels');
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState<string | null>(null);
  const [summary, setSummary]       = useState<any>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null);
    try {
      if (activeTab === 'vessels') {
        const data = await linescapeApi.vessels({ search: searchTerm || undefined, imo: imoFilter || undefined, limit: 50 });
        setVessels(data.items ?? []); setSummary(data.summary);
      } else if (activeTab === 'portcalls') {
        const data = await linescapeApi.portcalls({ vessel_imo: imoFilter || undefined, voyage: searchTerm || undefined, sort: 'eta', limit: 50 });
        setPortcalls(data.items ?? []); setSummary(data.summary);
      } else {
        const data = await linescapeApi.tracking({ vessel_imo: imoFilter || undefined, limit: 50 });
        setTracking(data.items ?? []); setSummary(data.summary);
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail ?? 'Request failed');
    } finally {
      setLoading(false);
    }
  }

  const tabStyle = (tab: string): React.CSSProperties => ({
    padding: '8px 18px', border: 'none', cursor: 'pointer', fontWeight: 600,
    fontSize: 13, borderRadius: '6px 6px 0 0',
    background: activeTab === tab ? '#0f2744' : '#e2e8f0',
    color: activeTab === tab ? '#fff' : '#334155',
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Vessel Tracker</h2>
          <p className="page-subtitle">Look up vessels, scheduled port calls and actual tracking events.</p>
        </div>
        {summary && <span className="badge badge-blue" style={{ fontSize: 13, padding: '6px 14px' }}>{summary.count} results</span>}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 0 }}>
        {(['vessels', 'portcalls', 'tracking'] as const).map(tab => (
          <button key={tab} style={tabStyle(tab)} onClick={() => setActiveTab(tab)}>
            {tab === 'vessels' ? '🚢 Vessels' : tab === 'portcalls' ? '📅 Port Calls' : '📍 Tracking'}
          </button>
        ))}
      </div>

      {/* Search form */}
      <form onSubmit={handleSearch} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderTop: '3px solid #0f2744', borderRadius: '0 8px 8px 8px', padding: '16px 20px', marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
          {activeTab !== 'tracking' && (
            <div className="field" style={{ margin: 0, flex: 1 }}>
              <label>{activeTab === 'vessels' ? 'Vessel Name / Call Sign' : 'Voyage Number'}</label>
              <input className="field-input" placeholder={activeTab === 'vessels' ? 'e.g. EVER GIVEN' : 'e.g. 0123E'} value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>
          )}
          <div className="field" style={{ margin: 0, flex: 1 }}>
            <label>IMO Number</label>
            <input className="field-input" placeholder="e.g. 9811000" value={imoFilter} onChange={e => setImoFilter(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Loading…' : '🔍 Search'}
          </button>
        </div>
      </form>

      {error && <div style={{ background: '#fee2e2', color: '#991b1b', padding: '12px 16px', borderRadius: 8, marginBottom: 16 }}>⚠️ {error}</div>}

      {/* Vessels table */}
      {activeTab === 'vessels' && vessels.length > 0 && (
        <div className="table-wrapper">
          <table className="data-table">
            <thead><tr>
              <th>Vessel Name</th><th>IMO</th><th>Call Sign</th><th>Carrier</th>
              <th>Type</th><th>Year Built</th><th>Max TEU</th><th>Flag</th>
            </tr></thead>
            <tbody>
              {vessels.map((v, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600 }}>{v.name}</td>
                  <td>{v.imo}</td><td>{v.call_sign ?? '—'}</td>
                  <td>{v.carrier?.name ?? '—'}</td><td>{v.ship_type ?? '—'}</td>
                  <td>{v.year_built ?? '—'}</td>
                  <td>{v.max_teu?.toLocaleString() ?? '—'}</td>
                  <td>{v.country?.name ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Port Calls table */}
      {activeTab === 'portcalls' && portcalls.length > 0 && (
        <div className="table-wrapper">
          <table className="data-table">
            <thead><tr>
              <th>Vessel</th><th>Voyage</th><th>Carrier</th><th>Port</th>
              <th>ETA</th><th>ETD</th><th>Route</th>
            </tr></thead>
            <tbody>
              {portcalls.map((pc, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600 }}>{pc.vessel?.name}</td>
                  <td>{pc.voyage}</td><td>{pc.carrier?.name}</td>
                  <td>{pc.port?.name} <span style={{ color: '#94a3b8', fontSize: 11 }}>({pc.port?.code})</span></td>
                  <td>{pc.eta ?? '—'} {pc.eta_time ? <span style={{ color: '#64748b' }}>{pc.eta_time}</span> : ''}</td>
                  <td>{pc.etd ?? '—'} {pc.etd_time ? <span style={{ color: '#64748b' }}>{pc.etd_time}</span> : ''}</td>
                  <td>{pc.route?.name ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tracking table */}
      {activeTab === 'tracking' && tracking.length > 0 && (
        <div className="table-wrapper">
          <table className="data-table">
            <thead><tr><th>Vessel</th><th>IMO</th><th>Port</th><th>Country</th><th>ATA</th><th>ATD</th></tr></thead>
            <tbody>
              {tracking.map((t, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600 }}>{t.vessel?.name}</td>
                  <td>{t.vessel?.imo}</td>
                  <td>{t.port?.name} <span style={{ color: '#94a3b8', fontSize: 11 }}>({t.port?.code})</span></td>
                  <td>{t.port?.country?.name}</td>
                  <td>{t.ata ? new Date(t.ata).toLocaleString() : '—'}</td>
                  <td>{t.atd ? new Date(t.atd).toLocaleString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default VesselTrackerPage;
