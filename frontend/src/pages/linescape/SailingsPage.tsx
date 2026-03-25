import React, { useState } from 'react';
import { linescapeApi } from '../../api/linescape';
import '../../styles.css';

interface Leg {
  start: { date: string; port: { name: string; code: string; country: { name: string } }; cutoff?: string };
  end:   { date: string; port: { name: string; code: string; country: { name: string } } };
  vessel: { name: string; imo: string };
  voyage: string;
  route:  { code: string; name: string };
  carrier?: { name: string; scac: string };
  distance?: { miles: number };
}
interface Sailing {
  carrier: { name: string; scac: string };
  duration: number;
  legs: Leg[];
}

function SailingsPage() {
  const [originCode, setOriginCode]           = useState('');
  const [destCode, setDestCode]               = useState('');
  const [startDateGte, setStartDateGte]       = useState('');
  const [carrierScac, setCarrierScac]         = useState('');
  const [transhipments, setTranshipments]     = useState('');
  const [withDistances, setWithDistances]     = useState(false);

  const [results, setResults]   = useState<Sailing[]>([]);
  const [summary, setSummary]   = useState<any>(null);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [rawFirst, setRawFirst] = useState<any>(null);
  const [showRaw, setShowRaw]   = useState(false);

  async function handleSearch(e: React.SyntheticEvent) {
    e.preventDefault();
    if (!originCode || !destCode) return;
    setLoading(true); setError(null);
    try {
      const data = await linescapeApi.sailings({
        origins_code: originCode,
        destinations_code: destCode,
        'start_date.gte': startDateGte || undefined,
        carriers_scac: carrierScac || undefined,
        transhipment_counts: transhipments || undefined,
        with_distances: withDistances ? 1 : undefined,
        sort: 'duration',
        limit: 50,
      });
      setSummary(data.summary);
      setResults(data.items ?? []);
      setRawFirst((data.items ?? [])[0] ?? null);
      setShowRaw(false);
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
          <h2 className="page-title">Sailings Search</h2>
          <p className="page-subtitle">Find direct and transshipment routes between any two ports — powered by Linescape API.</p>
        </div>
        {summary && (
          <span className="badge badge-blue" style={{ fontSize: 13, padding: '6px 14px' }}>
            {summary.count} result{summary.count !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Search form */}
      <form onSubmit={handleSearch} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '20px 24px', marginBottom: 24 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 14, marginBottom: 14 }}>
          <div className="field" style={{ margin: 0 }}>
            <label>Origin Port (LOCODE) <span className="required">*</span></label>
            <input className="field-input" placeholder="e.g. SGSIN" value={originCode} onChange={e => setOriginCode(e.target.value.toUpperCase())} required />
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label>Destination Port (LOCODE) <span className="required">*</span></label>
            <input className="field-input" placeholder="e.g. NLRTM" value={destCode} onChange={e => setDestCode(e.target.value.toUpperCase())} required />
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label>Depart From Date</label>
            <input className="field-input" type="date" value={startDateGte} onChange={e => setStartDateGte(e.target.value)} />
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label>Carrier SCAC</label>
            <input className="field-input" placeholder="e.g. MSCU" value={carrierScac} onChange={e => setCarrierScac(e.target.value.toUpperCase())} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
          <div className="field" style={{ margin: 0 }}>
            <label>Transhipments</label>
            <select className="field-select" style={{ width: 160 }} value={transhipments} onChange={e => setTranshipments(e.target.value)}>
              <option value="">Any</option>
              <option value="0">Direct only</option>
              <option value="0,1">Max 1 T/S</option>
              <option value="0,1,2">Max 2 T/S</option>
            </select>
          </div>
          <div className="field-checkbox-row" style={{ paddingTop: 20 }}>
            <label className="field-toggle">
              <input type="checkbox" checked={withDistances} onChange={e => setWithDistances(e.target.checked)} />
              <span className="toggle-slider" />
            </label>
            <span className="field-checkbox-label">Show distances</span>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: 18, marginLeft: 'auto' }} disabled={loading}>
            {loading ? 'Searching…' : '🔍 Search Sailings'}
          </button>
        </div>
      </form>

      {error && <div style={{ background: '#fee2e2', color: '#991b1b', padding: '12px 16px', borderRadius: 8, marginBottom: 16 }}>⚠️ {error}</div>}

      {/* Raw response inspector — helps verify field names match actual API */}
      {rawFirst && (
        <div style={{ marginBottom: 16, border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden', fontSize: 12 }}>
          <button
            onClick={() => setShowRaw(s => !s)}
            style={{
              width: '100%', padding: '8px 14px', background: '#f8fafc', border: 'none',
              textAlign: 'left', cursor: 'pointer', fontWeight: 600, color: '#475569',
              display: 'flex', justifyContent: 'space-between',
            }}
          >
            <span>🔍 Raw API response — first item (for field verification)</span>
            <span>{showRaw ? '▲ Hide' : '▼ Show'}</span>
          </button>
          {showRaw && (
            <pre style={{
              margin: 0, padding: '12px 14px', background: '#1e293b', color: '#e2e8f0',
              maxHeight: 400, overflowY: 'auto', fontSize: 11, lineHeight: 1.5,
            }}>
              {JSON.stringify(rawFirst, null, 2)}
            </pre>
          )}
        </div>
      )}

      {results.map((sailing, i) => (
        <div key={i} style={{ border: '1px solid #e2e8f0', borderRadius: 10, marginBottom: 14, overflow: 'hidden' }}>
          {/* Header */}
          <div style={{ background: '#0f2744', color: '#fff', padding: '10px 18px', display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ fontWeight: 700, fontSize: 15 }}>{sailing.carrier.name}</span>
            <span style={{ fontSize: 12, color: '#93c5fd' }}>{sailing.carrier.scac}</span>
            <span className="badge badge-teal" style={{ marginLeft: 'auto' }}>{sailing.duration} days</span>
            {sailing.legs.length > 1 && (
              <span className="badge badge-amber">{sailing.legs.length - 1} T/S</span>
            )}
          </div>
          {/* Legs */}
          <div style={{ padding: '14px 18px' }}>
            {sailing.legs.map((leg, li) => {
              // Per-leg carrier: use leg.carrier if present, otherwise fall back to sailing carrier
              const legCarrier = leg.carrier ?? sailing.carrier;
              const isLastLeg = li === sailing.legs.length - 1;

              return (
                <React.Fragment key={li}>
                  {/* Leg row */}
                  <div style={{ display: 'flex', alignItems: 'stretch', gap: 0 }}>

                    {/* Origin port block */}
                    <div style={{ flex: 1, minWidth: 180 }}>
                      <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700, marginBottom: 2 }}>
                        {li === 0 ? 'Origin' : `Leg ${li + 1} Origin`}
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#0f2744' }}>{leg.start.port.name}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{leg.start.port.code} · {leg.start.port.country.name}</div>
                      <div style={{ fontSize: 13, color: '#2563eb', marginTop: 4, fontWeight: 600 }}>{leg.start.date}</div>
                      {leg.start.cutoff && (
                        <div style={{ fontSize: 11, color: '#d97706' }}>Cutoff: {new Date(leg.start.cutoff).toLocaleString()}</div>
                      )}
                      {/* Carrier operating at this port */}
                      <div style={{ marginTop: 6, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        <span style={{
                          fontSize: 11, padding: '2px 7px', borderRadius: 4, fontWeight: 600,
                          background: '#f0f9ff', color: '#0369a1', border: '1px solid #bae6fd',
                        }}>
                          {legCarrier.scac}
                        </span>
                        <span style={{ fontSize: 11, color: '#64748b', alignSelf: 'center' }}>{legCarrier.name}</span>
                      </div>
                    </div>

                    {/* Centre: vessel + voyage + route */}
                    <div style={{
                      display: 'flex', flexDirection: 'column', alignItems: 'center',
                      justifyContent: 'center', padding: '0 20px', minWidth: 160,
                    }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#0f2744', textAlign: 'center' }}>{leg.vessel.name}</div>
                      <div style={{ fontSize: 10, color: '#94a3b8' }}>IMO {leg.vessel.imo}</div>
                      {leg.voyage && (
                        <div style={{
                          marginTop: 4, padding: '2px 8px', borderRadius: 4,
                          background: '#fefce8', border: '1px solid #fde68a',
                          fontSize: 11, fontFamily: 'monospace', fontWeight: 700, color: '#92400e',
                        }}>
                          Voy {leg.voyage}
                        </div>
                      )}
                      <div style={{ fontSize: 22, color: '#94a3b8', margin: '4px 0', lineHeight: 1 }}>→</div>
                      <div style={{ fontSize: 11, color: '#475569', fontWeight: 600, textAlign: 'center' }}>{leg.route.name}</div>
                      <div style={{ fontSize: 10, color: '#94a3b8' }}>{leg.route.code}</div>
                      {leg.distance && (
                        <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>{leg.distance.miles.toLocaleString()} mi</div>
                      )}
                    </div>

                    {/* End/Destination port block */}
                    <div style={{ flex: 1, minWidth: 180, textAlign: 'right' }}>
                      <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700, marginBottom: 2 }}>
                        {isLastLeg ? 'Destination' : `Leg ${li + 1} End`}
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#0f2744' }}>{leg.end.port.name}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{leg.end.port.code} · {leg.end.port.country.name}</div>
                      <div style={{ fontSize: 13, color: '#2563eb', marginTop: 4, fontWeight: 600 }}>{leg.end.date}</div>
                      {/* For transshipment end ports, show the next leg's carrier if different */}
                      {!isLastLeg && (() => {
                        const nextLegCarrier = sailing.legs[li + 1].carrier ?? sailing.carrier;
                        return (
                          <div style={{ marginTop: 6, display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                            <span style={{ fontSize: 11, color: '#64748b', alignSelf: 'center' }}>next:</span>
                            <span style={{
                              fontSize: 11, padding: '2px 7px', borderRadius: 4, fontWeight: 600,
                              background: nextLegCarrier.scac !== legCarrier.scac ? '#fef3c7' : '#f0f9ff',
                              color: nextLegCarrier.scac !== legCarrier.scac ? '#92400e' : '#0369a1',
                              border: `1px solid ${nextLegCarrier.scac !== legCarrier.scac ? '#fcd34d' : '#bae6fd'}`,
                            }}>
                              {nextLegCarrier.scac}
                            </span>
                            <span style={{ fontSize: 11, color: '#64748b', alignSelf: 'center' }}>{nextLegCarrier.name}</span>
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Divider between legs */}
                  {!isLastLeg && (
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 8,
                      margin: '10px 0', color: '#94a3b8',
                    }}>
                      <div style={{ flex: 1, borderTop: '1px dashed #e2e8f0' }} />
                      <span style={{ fontSize: 11, fontWeight: 600, color: '#64748b', whiteSpace: 'nowrap' }}>
                        ⬇ Transshipment
                      </span>
                      <div style={{ flex: 1, borderTop: '1px dashed #e2e8f0' }} />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      ))}

      {!loading && results.length === 0 && summary && (
        <div className="table-empty"><span className="table-empty-icon">🚢</span>No sailings found for this route.</div>
      )}
    </div>
  );
}

export default SailingsPage;
