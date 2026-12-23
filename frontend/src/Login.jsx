import React from "react";
import { Store } from "lucide-react";
import { api } from "./context/AppContext";
import PasswordInput from "./PasswordInput.jsx";

export default function Login() {
  const [name, setName] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");

  const submit = async e => {
    e.preventDefault();
    try {
      const { token, id } = await api("/api/login", { name, password });
      sessionStorage.setItem("mbw-token", token);
      sessionStorage.setItem("mbw-session", id);
      location.reload();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="login-page">
      <form className="rule-modal login-box" onSubmit={submit}>
        <div className="brand-icon"><Store size={21} /></div>
        <h2>Multibrand Workshop Loyalty</h2>
        <div className="form-field">
          <label>User ID / Username <span className="req">*</span></label>
          <input required autoFocus value={name} onChange={e => setName(e.target.value)} />
        </div>
        <div className="form-field">
          <label>Password <span className="req">*</span></label>
          <PasswordInput required value={password} onChange={e => setPassword(e.target.value)} />
        </div>
        {error && <p className="login-error" role="alert">{error}</p>}
        <button type="submit" className="primary-btn">Log in</button>
      </form>
    </div>
  );
}
