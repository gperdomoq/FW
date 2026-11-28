type Props = {
  name: string;
  label: string;
  value: string;
  error?: string;
  type?: string;
  textarea?: boolean;
  opciones?: string[];
  onChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => void;
  onBlur?: (
    e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => void;
};


export default function Campo({
  name,
  label,
  value,
  error,
  type = "text",
  textarea,
  opciones,
  onChange,
  onBlur,
}: Props) {
  const inputProps = {
    id: name,
    name,
    value,
    onChange,
    onBlur,
    "aria-invalid": !!error,
    "aria-describedby": error ? `${name}-error` : undefined,
    "data-cy": `input-${name}`,
    className: "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2",
  };

  return (
    <div className="mt-4">
      <label htmlFor={name} className="block font-semibold">
        {label}
      </label>

      {textarea ? (
        <textarea rows={4} {...inputProps} />
      ) : opciones ? (
        <select {...inputProps}>
          {opciones.map((op) => (
            <option key={op} value={op}>
              {op}
            </option>
          ))}
        </select>
      ) : (
        <input type={type} {...inputProps} />
      )}

      {error && (
        <p id={`${name}-error`} role="alert" className="mt-1 text-sm text-red-700" data-cy={`error-${name}`}>
          {error}
        </p>
      )}
    </div>
  );
}
