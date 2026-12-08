import React, { useEffect, useId, useRef } from 'react';
import './Dialog.css';

/**
 * 站內對話框，取代瀏覽器原生 confirm/alert。
 * actions 依序渲染；開啟時焦點落在第一個動作；Esc 與點遮罩觸發 onCancel（未提供則不可取消）。
 * @param {{
 *   open: boolean,
 *   title: string,
 *   children?: React.ReactNode,
 *   actions: { label: string, onClick: () => void, primary?: boolean, testId?: string }[],
 *   onCancel?: () => void,
 *   testId?: string,
 * }} props
 */
const Dialog = ({ open, title, children, actions, onCancel, testId }) => {
  const panelRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const first = panelRef.current?.querySelector('button');
    if (first) first.focus();
    return () => {
      if (previous && typeof previous.focus === 'function') previous.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open || !onCancel) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="dialog-scrim" onClick={onCancel} data-testid={testId ? `${testId}-scrim` : undefined}>
      <div
        className="dialog-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid={testId}
        ref={panelRef}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="dialog-title" id={titleId}>{title}</h2>
        {children && <div className="dialog-body">{children}</div>}
        <div className="dialog-actions">
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              className={action.primary ? 'btn btn-primary' : 'btn'}
              onClick={action.onClick}
              data-testid={action.testId}
            >
              {action.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dialog;
