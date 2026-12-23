import React from "react";
import { Eye, EyeOff } from "lucide-react";

// Password box with an eye button to show or hide what is typed
export default function PasswordInput(props) {
  const [visible, setVisible] = React.useState(false);
  return (
    <div className="password-field">
      <input {...props} type={visible ? "text" : "password"} />
      <button
        type="button"
        className="password-toggle"
        aria-label={visible ? "Hide password" : "Show password"}
        title={visible ? "Hide password" : "Show password"}
        onClick={() => setVisible(v => !v)}
      >
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  );
}
