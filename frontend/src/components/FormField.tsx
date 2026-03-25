import '../styles.css';

interface Option { value: string | number; label: string; }

interface FormFieldProps {
  label: string;
  name: string;
  value: any;
  onChange: (name: string, value: any) => void;
  type?: 'text' | 'number' | 'datetime-local' | 'select' | 'checkbox' | 'textarea';
  options?: Option[];
  required?: boolean;
}

function FormField({ label, name, value, onChange, type = 'text', options = [], required }: FormFieldProps) {
  if (type === 'checkbox') {
    return (
      <div className="field">
        <label>{label}</label>
        <div className="field-checkbox-row">
          <label className="field-toggle">
            <input type="checkbox" checked={!!value} onChange={e => onChange(name, e.target.checked)} />
            <span className="toggle-slider" />
          </label>
          <span className="field-checkbox-label">{value ? 'Yes' : 'No'}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="field">
      <label>
        {label}
        {required && <span className="required">*</span>}
      </label>
      {type === 'select' ? (
        <select
          className="field-select"
          value={value ?? ''}
          onChange={e => onChange(name, e.target.value || null)}
        >
          <option value="">— select —</option>
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : type === 'textarea' ? (
        <textarea
          className="field-textarea"
          value={value ?? ''}
          onChange={e => onChange(name, e.target.value || null)}
        />
      ) : (
        <input
          className="field-input"
          type={type}
          value={value ?? ''}
          onChange={e => onChange(name, type === 'number' ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value || null)}
          required={required}
        />
      )}
    </div>
  );
}

export default FormField;
