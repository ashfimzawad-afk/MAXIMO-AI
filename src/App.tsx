import { useEffect, useRef, useState } from "react";
import { ArrowUp, Menu, Plus, Sparkles, PanelLeftClose, Settings2, Paperclip, Globe2, ChevronDown, Bot, Zap, MessageSquare, X } from "lucide-react";

type Message = { role: "user" | "assistant"; content: string };
type Provider = "gemini" | "openai" | "groq";

const providerNames: Record<Provider, string> = { gemini: "Gemini", openai: "GPT", groq: "Groq" };

export default function App() {
  const [provider, setProvider] = useState<Provider>("gemini");
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [sidebar, setSidebar] = useState(true);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, busy]);

  async function sendMessage() {
    const message = prompt.trim();
    if (!message || busy) return;
    const next = [...messages, { role: "user" as const, content: message }];
    setMessages(next); setPrompt(""); setBusy(true); setError("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, message, history: messages.slice(-12) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The AI service could not respond.");
      setMessages([...next, { role: "assistant", content: data.reply }]);
    } catch (err) {
      const reason = err instanceof Error ? err.message : "Something went wrong.";
      setError(reason);
      setMessages(next);
    } finally { setBusy(false); }
  }

  return <div className="app-shell">
    {sidebar && <aside className="sidebar">
      <div className="brand-row"><div className="brand-mark"><Sparkles size={19}/></div><span>MAXIMO<span className="brand-ai"> AI</span></span><button className="icon-btn sidebar-close" onClick={() => setSidebar(false)} aria-label="Close sidebar"><PanelLeftClose size={18}/></button></div>
      <button className="new-chat" onClick={() => { setMessages([]); setError(""); }}><Plus size={17}/> New chat</button>
      <div className="side-label">WORKSPACE</div>
      <button className="side-link active"><MessageSquare size={17}/> Chat</button>
      <button className="side-link" onClick={() => setError("More MAXIMO tools are coming soon.")}><Globe2 size={17}/> Explore</button>
      <div className="sidebar-bottom"><div className="profile"><div className="avatar">M</div><div><strong>MAXIMO User</strong><small>Free workspace</small></div><Settings2 size={17}/></div></div>
    </aside>}
    <main className="main-panel">
      <header className="topbar">
        <div className="top-left">{!sidebar && <button className="icon-btn" onClick={() => setSidebar(true)} aria-label="Open sidebar"><Menu size={19}/></button>}<span className="mobile-brand">MAXIMO AI</span><div className="model-select"><Bot size={17}/><select aria-label="AI model provider" value={provider} onChange={e => setProvider(e.target.value as Provider)}><option value="gemini">Gemini</option><option value="openai">GPT</option><option value="groq">Groq</option></select><ChevronDown size={14}/></div></div>
        <div className="top-right"><span className="status-dot"/> <span>AI workspace</span></div>
      </header>
      <section className={messages.length ? "conversation has-messages" : "conversation"}>
        {messages.length === 0 ? <div className="welcome">
          <div className="welcome-icon"><Sparkles size={25}/></div>
          <div className="eyebrow">YOUR INTELLIGENCE, AMPLIFIED</div>
          <h1>What can I help<br/><span>you explore?</span></h1>
          <p>One workspace. Multiple intelligent models.<br/>Meet your new way to think, create, and build.</p>
          <div className="suggestions">
            {["Explain a complex idea simply","Help me write something great","Build a website with me","Brainstorm creative ideas"].map((item, i) => <button key={item} onClick={() => setPrompt(item)}><span>{["✳","⌁","⌘","✧"][i]}</span>{item}</button>)}
          </div>
        </div> : <div className="messages">{messages.map((m, i) => <article className={m.role === "user" ? "message user-message" : "message assistant-message"} key={i}><div className="message-avatar">{m.role === "user" ? "Y" : <Sparkles size={16}/>}</div><div className="message-body"><div className="message-name">{m.role === "user" ? "You" : "MAXIMO AI"}</div><p>{m.content}</p></div></article>)}{busy && <article className="message assistant-message"><div className="message-avatar"><Sparkles size={16}/></div><div className="message-body"><div className="message-name">MAXIMO AI · {providerNames[provider]}</div><div className="typing"><i/><i/><i/></div></div></article>}<div ref={endRef}/></div>}
      </section>
      <div className="composer-wrap">
        {error && <div className="error-note"><span>{error}</span><button onClick={() => setError("")} aria-label="Dismiss"><X size={14}/></button></div>}
        <div className="composer"><textarea value={prompt} onChange={e => setPrompt(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void sendMessage(); } }} placeholder="Message MAXIMO AI..." rows={1} aria-label="Message MAXIMO AI"/><div className="composer-tools"><div className="tool-left"><button className="tool-btn" title="Attachments coming soon" onClick={() => setError("File uploads are coming in a future update.")}><Paperclip size={17}/></button><button className="tool-btn web-tool" title="Web search coming soon" onClick={() => setError("Web search is coming soon.")}><Globe2 size={16}/><span>Search</span></button><span className="provider-hint"><Zap size={13}/>{providerNames[provider]}</span></div><button className="send-btn" onClick={() => void sendMessage()} disabled={!prompt.trim() || busy} aria-label="Send message"><ArrowUp size={19}/></button></div></div>
        <div className="disclaimer">MAXIMO AI can make mistakes. Check important information.</div>
      </div>
    </main>
  </div>;
}
