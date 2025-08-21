import React, { useEffect, useState } from "react";

const LS_KEYS = {
  USERS: "indiaflix_users",
  CURRENT_USER: "indiaflix_current_user",
  MOVIES: "indiaflix_movies",
  SETTINGS: "indiaflix_settings",
};

const ADMIN = {
  email: "monulohchab20@gmail.com",
  password: "Monu@2323",
  role: "admin",
  name: "Admin",
};

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function ensureAdminPresent() {
  const users = loadJSON(LS_KEYS.USERS, []);
  const exists = users.some((u) => u.email === ADMIN.email);
  if (!exists) {
    users.push({ ...ADMIN });
    saveJSON(LS_KEYS.USERS, users);
  }
}

const Input = ({ label, type = "text", value, onChange, placeholder, required, autoComplete }) => (
  <label className="block mb-3">
    <span className="block text-sm text-gray-600 mb-1">{label}</span>
    <input
      className="w-full rounded-2xl border border-gray-300 p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      required={required}
      autoComplete={autoComplete}
    />
  </label>
);

const FileInput = ({ label, accept, onChange, required }) => (
  <label className="block mb-3">
    <span className="block text-sm text-gray-600 mb-1">{label}</span>
    <input className="w-full" type="file" accept={accept} onChange={(e) => onChange(e.target.files[0])} required={required} />
  </label>
);

const Button = ({ children, onClick, type = "button", variant = "primary", disabled }) => {
  const base = "px-4 py-2 rounded-2xl shadow-sm transition-transform active:scale-95";
  const styles =
    variant === "primary"
      ? "bg-indigo-600 text-white hover:bg-indigo-700"
      : variant === "ghost"
      ? "bg-transparent text-indigo-600 hover:bg-indigo-50"
      : variant === "danger"
      ? "bg-red-600 text-white hover:bg-red-700"
      : "bg-gray-200";
  return (
    <button type={type} onClick={onClick} className={`${base} ${styles}`} disabled={disabled}>
      {children}
    </button>
  );
};

const Card = ({ children }) => <div className="rounded-2xl border border-gray-200 shadow-sm p-4 bg-white">{children}</div>;

const SectionTitle = ({ children, right }) => (
  <div className="flex items-center justify-between mb-3">
    <h3 className="text-lg font-semibold">{children}</h3>
    {right}
  </div>
);

function AuthView({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    ensureAdminPresent();
  }, []);

  const switchMode = () => {
    setError("");
    setMode((m) => (m === "login" ? "register" : "login"));
  };

  const handleRegister = (e) => {
    e.preventDefault();
    const users = loadJSON(LS_KEYS.USERS, []);
    if (users.some((u) => u.email === email)) {
      setError("Email already registered.");
      return;
    }
    const newUser = { name: name || email.split("@")[0], email, password, role: "user" };
    users.push(newUser);
    saveJSON(LS_KEYS.USERS, users);
    saveJSON(LS_KEYS.CURRENT_USER, { email: newUser.email });
    onLogin(newUser);
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const users = loadJSON(LS_KEYS.USERS, []);
    if (email === ADMIN.email && password === ADMIN.password) {
      saveJSON(LS_KEYS.CURRENT_USER, { email: ADMIN.email });
      onLogin(ADMIN);
      return;
    }
    const found = users.find((u) => u.email === email && u.password === password);
    if (!found) {
      setError("Invalid credentials.");
      return;
    }
    saveJSON(LS_KEYS.CURRENT_USER, { email: found.email });
    onLogin(found);
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-indigo-50 to-white flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-extrabold">IndiaFlix</h1>
        </div>
        <Card>
          <form onSubmit={mode === "login" ? handleLogin : handleRegister}>
            {mode === "register" && <Input label="Name" value={name} onChange={setName} placeholder="Your name" required />}<Input label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" required autoComplete="email" />
            <Input label="Password" type="password" value={password} onChange={setPassword} placeholder={mode === "login" ? "Your password" : "Create a strong password"} required autoComplete={mode === "login" ? "current-password" : "new-password"} />
            {error && <p className="text-red-600 text-sm mb-3">{error}</p>}
            <div className="flex items-center gap-3">
              <Button type="submit">{mode === "login" ? "Login" : "Register"}</Button>
              <Button variant="ghost" onClick={switchMode} type="button">{mode === "login" ? "New here? Register" : "Have an account? Login"}</Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}

function AdminPanel({ currentUser, onLogout }) {
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [posterFile, setPosterFile] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [movies, setMovies] = useState(() => loadJSON(LS_KEYS.MOVIES, []));
  const [settings, setSettings] = useState(() => loadJSON(LS_KEYS.SETTINGS, { appName: "IndiaFlix", logo: "" }));

  useEffect(() => {
    saveJSON(LS_KEYS.MOVIES, movies);
  }, [movies]);

  useEffect(() => {
    saveJSON(LS_KEYS.SETTINGS, settings);
  }, [settings]);

  const addMovie = (e) => {
    e.preventDefault();
    if (!title || !videoFile) return;
    const m = {
      id: crypto.randomUUID(),
      title,
      desc,
      poster: posterFile ? URL.createObjectURL(posterFile) : `https://placehold.co/600x900?text=${encodeURIComponent(title)}`,
      video: URL.createObjectURL(videoFile),
      createdAt: new Date().toISOString(),
      uploadedBy: currentUser.email,
    };
    setMovies((prev) => [m, ...prev]);
    setTitle("");
    setDesc("");
    setPosterFile(null);
    setVideoFile(null);
  };

  const removeMovie = (id) => {
    setMovies((ms) => ms.filter((m) => m.id !== id));
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <header className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold">Admin Panel – {settings.appName}</h2>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">{currentUser.email}</span>
          <Button variant="ghost" onClick={onLogout}>Logout</Button>
        </div>
      </header>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <SectionTitle>Upload a Movie</SectionTitle>
          <form onSubmit={addMovie} className="space-y-2">
            <Input label="Title" value={title} onChange={setTitle} placeholder="Movie title" required />
            <Input label="Description" value={desc} onChange={setDesc} placeholder="Short description" />
            <FileInput label="Poster Image" accept="image/*" onChange={setPosterFile} />
            <FileInput label="Video File (.mp4)" accept="video/mp4" onChange={setVideoFile} required />
            <div className="flex gap-2">
              <Button type="submit">Add Movie</Button>
            </div>
          </form>
        </Card>
        <Card>
          <SectionTitle>All Movies</SectionTitle>
          <div className="max-h-96 overflow-auto space-y-2">
            {movies.length === 0 && <div className="text-sm text-gray-500">No movies yet. Add your first one!</div>}
            {movies.map((m) => (
              <div key={m.id} className="flex items-center gap-3 p-2 border border-gray-200 rounded-xl">
                <img src={m.poster} alt={m.title} className="w-12 h-16 object-cover rounded-lg" />
                <div className="flex-1">
                  <div className="font-medium">{m.title}</div>
                  <div className="text-xs text-gray-500">{new Date(m.createdAt).toLocaleString()}</div>
                </div>
                <Button variant="danger" onClick={() => removeMovie(m.id)}>Remove</Button>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <SectionTitle>Settings</SectionTitle>
          <div className="space-y-2">
            <Input label="App Name" value={settings.appName} onChange={(v) => setSettings({ ...settings, appName: v })} />
            <FileInput label="Logo" accept="image/*" onChange={(file) => setSettings({ ...settings, logo: URL.createObjectURL(file) })} />
            {settings.logo && <img src={settings.logo} alt="Logo" className="h-16" />}
          </div>
        </Card>
      </div>
    </div>
  );
}

function UserApp({ currentUser, onLogout }) {
  const [movies, setMovies] = useState(() => loadJSON(LS_KEYS.MOVIES, []));
  const [query, setQuery] = useState("");
  const [playing, setPlaying] = useState(null);
  const [settings] = useState(() => loadJSON(LS_KEYS.SETTINGS, { appName: "IndiaFlix", logo: "" }));

  useEffect(() => {
    const unsub = () => setMovies(loadJSON(LS_KEYS.MOVIES, []));
    window.addEventListener("storage", unsub);
    return () => window.removeEventListener("storage", unsub);
  }, []);

  const filtered = movies.filter((m) => m.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="min-h-screen bg-white">
      <nav className="sticky top-0 z-10 bg-white/80 backdrop-blur border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
          {settings.logo && <img src={settings.logo} alt="Logo" className="h-8" />}
          <div className="font-extrabold text-xl">{settings.appName}</div>
          <div className="flex-1" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search movies..." className="w-64 max-w-[50vw] rounded-xl border border-gray-300 p-2 text-sm" />
          <div className="ml-3 text-sm text-gray-600">{currentUser.name || currentUser.email}</div>
          <Button variant="ghost" onClick={() => { setPlaying(null); onLogout(); }}>Logout</Button>
        </div>
      </nav>
      {playing && (
        <div className="fixed inset-0 bg-black/80 z-20 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl bg-black rounded-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-3 bg-zinc-900">
              <div className="text-white font-semibold truncate pr-3">{playing.title}</div>
              <Button variant="ghost" onClick={() => setPlaying(null)}>Close</Button>
            </div>
            <video src={playing.video} controls autoPlay className="w-full aspect-video bg-black" />
          </div>
        </div>
      )}
      <main className="max-w-6xl mx-auto px-4 py-6">
        <SectionTitle right={<div className="text-sm text-gray-500">{filtered.length} movie(s)</div>}>Browse Movies</SectionTitle>
        {filtered.length === 0 ? (
          <Card>
            <div className="text-sm text-gray-600">No movies yet. Ask admin to upload some!</div>
          </Card>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {filtered.map((m) => (
              <div key={m.id} className="group cursor-pointer" onClick={() => setPlaying(m)}>
                <div className="relative">
                  <img src={m.poster} alt={m.title} className="w-full aspect-[2/3] object-cover rounded-2xl border border-gray-200 shadow-sm" />
                  <div className="absolute inset-0 rounded-2xl bg-black/0 group-hover:bg-black/20 transition" />
                </div>
                <div className="mt-2">
                  <div className="font-medium truncate" title={m.title}>{m.title}</div>
                  <div className="text-xs text-gray-500 line-clamp-2 min-h-[2rem]">{m.desc}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default function App() {
  const [booted, setBooted] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    ensureAdminPresent();
    const session = loadJSON(LS_KEYS.CURRENT_USER, null);
    if (session && session.email) {
      if (session.email === ADMIN.email) {
        setCurrentUser(ADMIN);
      } else {
        const users = loadJSON(LS_KEYS.USERS, []);
        const me = users.find((u) => u.email === session.email);
        if (me) setCurrentUser(me);
      }
    }
    setBooted(true);
  }, []);

  const handleLogin = (user) => {
    saveJSON(LS_KEYS.CURRENT_USER, { email: user.email });
    setCurrentUser(user);
  };

  const handleLogout = () => {
    localStorage.removeItem(LS_KEYS.CURRENT_USER);
    setCurrentUser(null);
  };

  if (!booted) return null;

  if (!currentUser) {
    return <AuthView onLogin={handleLogin} />;
  }

  const isAdmin = currentUser && currentUser.role === "admin";

  return isAdmin ? (
    <AdminPanel currentUser={currentUser} onLogout={handleLogout} />
  ) : (
    <UserApp currentUser={currentUser} onLogout={handleLogout} />
  );
}
