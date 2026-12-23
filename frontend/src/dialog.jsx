import React from "react";

let show = null;

// const ok = await ask({ message: "..." });
export function ask(options) {
  return new Promise(resolve => show({ ...options, resolve }));
}

export function notify(message, title = "Done") {
  return ask({ title, message, ok: "OK", single: true });
}

export function DialogHost() {
  const [box, setBox] = React.useState(null);
  show = setBox;

  if (!box) return null;

  const close = answer => {
    setBox(null);
    box.resolve(answer);
  };

  return (
    <div className="modal-overlay dialog-overlay" onKeyDown={e => e.key === "Escape" && close(false)}>
      <div className="dialog-box" role="alertdialog" aria-modal="true" aria-labelledby="dialog-title">
        <h3 id="dialog-title">{box.title || "Please confirm"}</h3>
        <p>{box.message}</p>
        <div className="modal-actions">
          {!box.single && (
            <button type="button" className="cancel-btn" autoFocus onClick={() => close(false)}>
              Cancel
            </button>
          )}
          <button
            type="button"
            className={box.danger ? "primary-btn danger-btn" : "primary-btn"}
            autoFocus={box.single}
            onClick={() => close(true)}
          >
            {box.ok || "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
