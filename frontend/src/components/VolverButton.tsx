import React from 'react';

interface VolverButtonBaseProps {
  etiqueta: string;
  testId?: string;
  disabled?: boolean;
  className?: string;
  sinContenedor?: boolean;
}

interface VolverButtonActionProps extends VolverButtonBaseProps {
  onClick: () => void;
  href?: never;
}

interface VolverButtonLinkProps extends VolverButtonBaseProps {
  href: string;
  onClick?: never;
}

export type VolverButtonProps = VolverButtonActionProps | VolverButtonLinkProps;

export const VolverButton: React.FC<VolverButtonProps> = ({
  etiqueta,
  testId,
  disabled = false,
  className = '',
  sinContenedor = false,
  ...rest
}) => {
  const clases = `btn-volver${className ? ` ${className}` : ''}`;

  const contenido = (
    <>
      <span className="btn-volver-icono" aria-hidden="true">
        ←
      </span>
      <span className="btn-volver-texto">{etiqueta}</span>
    </>
  );

  const control =
    'href' in rest && typeof rest.href === 'string' ? (
      <a href={rest.href} className={clases} data-testid={testId}>
        {contenido}
      </a>
    ) : (
      <button
        type="button"
        className={clases}
        onClick={rest.onClick}
        disabled={disabled}
        data-testid={testId}
      >
        {contenido}
      </button>
    );

  if (sinContenedor) {
    return control;
  }

  return <div className="nav-back-bar">{control}</div>;
};
