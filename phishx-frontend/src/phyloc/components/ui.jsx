import { useId } from "react";
import { LoaderCircle } from "lucide-react";

export function Button({ variant = "primary", busy = false, icon: Icon, children, className = "", ...props }) {
  return (
    <button type="button" {...props} className={`button button-${variant} ${className}`} disabled={props.disabled || busy} aria-busy={busy || undefined}>
      {busy ? <LoaderCircle size={17} className="spin" aria-hidden="true" /> : Icon && <Icon size={17} strokeWidth={1.9} aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Field({ label, hint, error, children }) {
  const id = useId();
  const note = error || hint;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, "aria-describedby": note ? `${id}-note` : undefined, "aria-invalid": error ? true : undefined })}
      {note && (
        <p id={`${id}-note`} className={error ? "field-note is-error" : "field-note"} role={error ? "alert" : undefined}>
          {note}
        </p>
      )}
    </div>
  );
}

// A row of choices where exactly one is on. Real radio buttons, so the keyboard works as expected.
export function Choice({ label, options, value, onChange, hideLabel = false }) {
  const name = useId();
  return (
    <fieldset className="choice">
      <legend className={hideLabel ? "sr-only" : undefined}>{label}</legend>
      <div className="choice-row">
        {options.map((option) => (
          <label key={option.value} className={option.value === value ? "is-on" : undefined}>
            <input type="radio" name={name} value={option.value} checked={option.value === value} onChange={() => onChange(option.value)} />
            {option.label}
            {option.count !== undefined && <span className="count">{option.count}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Empty({ title, children, action }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function TableFrame({ label, children }) {
  return (
    <div className="table-frame" role="region" aria-label={label} tabIndex={0}>
      {children}
    </div>
  );
}
