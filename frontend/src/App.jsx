import { useState, useEffect, useRef, Component } from 'react'
import supabase from './supabaseClient'
import './App.css'

// --- ERROR BOUNDARY COMPONENT ---
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Critical UI Error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="loader-container" style={{ background: '#0a0a0c', color: '#fff', textAlign: 'center', padding: '20px' }}>
          <h2 style={{ marginBottom: '10px' }}>Something went wrong.</h2>
          <p style={{ color: '#9494a4', marginBottom: '20px' }}>{this.state.error?.message || 'An unexpected error occurred.'}</p>
          <button 
            onClick={() => window.location.reload()} 
            style={{ padding: '10px 20px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
          >
            Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  console.log("[App] Component initialized");
  
  const BASE_URL = import.meta.env.VITE_API_URL || '/api'
  const [userEmail, setUserEmail] = useState(null)
  const [avatarUrl, setAvatarUrl] = useState(null)
  const [backendUserId, setBackendUserId] = useState(null)
  const [telegramId, setTelegramId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [connectCode, setConnectCode] = useState(null)

  // Sidebar task state
  const [tasks, setTasks] = useState([])
  const [selectedCategory, setSelectedCategory] = useState('pending')

  // Multi-Session State
  const [chats, setChats] = useState([])
  const [currentChatId, setCurrentChatId] = useState(null)
  
  // Responsive State
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  // Chat State
  const [chatInput, setChatInput] = useState('')
  const [chatHistory, setChatHistory] = useState([])
  const [isThinking, setIsThinking] = useState(false)
  const chatEndRef = useRef(null)

  useEffect(() => {
    console.log("[App] Mount: Setting up auth listener");
    
    // Safety check
    if (!supabase || !supabase.auth) {
      console.error("[Supabase Error] Auth client is undefined. Check configuration.");
      setLoading(false);
      return;
    }

    const getSession = async () => {
      try {
        console.log("[Auth] Getting session...");
        const { data } = await supabase.auth.getSession()
        const user = data.session?.user ?? null;
        if (user) {
          await handleAuthSuccess(user);
        }
      } catch (err) {
        console.error("[Auth Error] getSession failed:", err);
      } finally {
        setLoading(false);
      }
    }

    getSession();

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      console.log(`[Auth Event] ${event}`);
      const user = session?.user ?? null;
      if (user) {
        handleAuthSuccess(user);
      } else {
        setUserEmail(null);
        setAvatarUrl(null);
        setBackendUserId(null);
      }
    });

    return () => {
      listener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (backendUserId) {
      console.log("[App] User ID detected:", backendUserId);
      fetchTasks()
      fetchUserChats()
    }
  }, [backendUserId])

  useEffect(() => {
    if (currentChatId) {
      console.log("[App] Current Chat selected:", currentChatId);
      fetchThreadHistory(currentChatId)
      setIsSidebarOpen(false)
    } else {
      setChatHistory([])
    }
  }, [currentChatId])

  useEffect(() => {
    scrollToBottom()
  }, [chatHistory, isThinking])

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleAuthSuccess = async (user) => {
    console.log("[Auth] handleAuthSuccess called for:", user.email);
    try {
      setUserEmail(user.email);
      setAvatarUrl(user.user_metadata?.avatar_url || null);
      console.log("[API] Syncing user with backend...");
      
      const response = await fetch(`${BASE_URL}/create-user`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ auth_id: user.id, email: user.email }),
      }).catch(err => { throw new Error(`Backend unreachable: ${err.message}`) });

      const result = await response.json();
      if (result.user) {
        console.log("[API] Backend sync successful. User ID:", result.user.id);
        setBackendUserId(result.user.id);
        fetchUserStatus(result.user.id);
      }
    } catch (error) {
      console.error("[Auth Success Error] Critical failure during sync:", error);
    }
  }

  console.log(`[App] Rendering view. State: loading=${loading}, user=${userEmail ? 'Logged In' : 'Guest'}`);

  const fetchUserStatus = async (id) => {
    try {
      const response = await fetch(`${BASE_URL}/user/${id}`)
      const data = await response.json()
      console.log("[API] User Status fetched:", !!data.telegram_id);
      if (data.telegram_id) setTelegramId(data.telegram_id)
    } catch (error) {
      console.error('[API Error] User status fetch failed:', error)
    }
  }

  const fetchTasks = async () => {
    try {
      const response = await fetch(`${BASE_URL}/tasks/${backendUserId}`)
      const result = await response.json()
      console.log("[API] Tasks fetched:", result.data?.length || 0);
      if (result.data) setTasks(result.data)
    } catch (error) {
      console.error('[API Error] Task fetch failed:', error)
    }
  }

  const fetchUserChats = async () => {
    try {
      const response = await fetch(`${BASE_URL}/chats/${backendUserId}`)
      const data = await response.json()
      console.log("[API] Chats fetched:", data.chats?.length || 0);
      if (data.chats) {
        setChats(data.chats)
        if (data.chats.length > 0 && !currentChatId) {
          setCurrentChatId(data.chats[0].id)
        }
      }
    } catch (error) {
      console.error('[API Error] Chats fetch failed:', error)
    }
  }

  const fetchThreadHistory = async (chatId) => {
    try {
      const response = await fetch(`${BASE_URL}/messages/chat/${chatId}`)
      const data = await response.json()
      console.log("[API] History fetched for chat:", chatId);
      if (data.messages) {
        setChatHistory(data.messages)
      }
    } catch (error) {
      console.error('[API Error] thread history fetch failed:', error)
    }
  }

  const handleNewChat = async () => {
    try {
      console.log("[API] Creating new chat session...");
      const response = await fetch(`${BASE_URL}/chats`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: backendUserId, title: 'New Chat' }),
      })
      const data = await response.json()
      if (data.chat) {
        setChats([data.chat, ...chats])
        setCurrentChatId(data.chat.id)
        return data.chat.id
      }
    } catch (error) {
      console.error('[API Error] New chat creation failed:', error)
    }
    return null
  }

  const handleCompleteTask = async (taskId) => {
    try {
      await fetch(`${BASE_URL}/complete-task`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task_id: taskId }),
      })
      fetchTasks()
    } catch (error) {
      console.error('[API Error] Task completion failed:', error)
    }
  }

  const handleSendChat = async (e) => {
    e.preventDefault()
    if (!chatInput || isThinking) return
    
    setIsThinking(true)
    const input = chatInput
    setChatInput('')

    try {
      let chatId = currentChatId
      if (!chatId) {
        chatId = await handleNewChat()
        if (!chatId) throw new Error('Could not create session')
      }

      setChatHistory(prev => [...prev, { role: 'user', content: input }])

      console.log("[API] Sending message to AI...");
      const response = await fetch(`${BASE_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: input, 
          user_id: backendUserId,
          chat_id: chatId
        }),
      })

      const data = await response.json()
      console.log("[API] AI response received");
      if (data.reply) {
        setChatHistory(prev => [...prev, { role: 'ai', content: data.reply }])
        if (data.intent === 'add_task' || data.intent === 'get_tasks') fetchTasks()
        fetchUserChats()
      } else {
        throw new Error(data.error || 'Empty reply from AI')
      }
    } catch (error) {
      console.error('[API Chat Error]', error);
      setChatHistory(prev => [...prev, { role: 'ai', content: `Error: ${error.message}` }])
    } finally {
      setIsThinking(false)
    }
  }

  const generateCode = async () => {
    try {
      console.log("[API] Generating Telegram connect code...");
      const response = await fetch(`${BASE_URL}/generate-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: backendUserId }),
      })
      const data = await response.json()
      if (data.code) {
        setConnectCode(data.code)
        window.open(`https://t.me/ceova_bot?start=${data.code}`, '_blank')
      }
    } catch (error) {
      console.error('[API Error] Code generation failed:', error)
    }
  }

  const login = async () => {
    try {
      await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin }
      })
    } catch (err) {
      console.error("[Auth] Login failed:", err);
    }
  }

  const logout = async () => {
    try {
      await supabase.auth.signOut()
      setUserEmail(null)
      setBackendUserId(null)
      setChats([])
      setCurrentChatId(null)
      setChatHistory([])
    } catch (err) {
      console.error("[Auth] Logout failed:", err);
    }
  }

  if (loading) {
    return (
      <div className="loader-container">
        <div className="loader-spinner"></div>
        <span>Initializing Ceova...</span>
      </div>
    )
  }

  if (!userEmail) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h1>Ceova Task AI</h1>
          <p>Your premium conversational productivity engine. Manage tasks, sessions, and memory in one unified interface.</p>
          <button onClick={login} className="btn-login">
            <svg width="20" height="20" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
            Sign in with Google
          </button>
        </div>
      </div>
    )
  }

  const pendingTasks = tasks.filter(t => t.status === 'pending')
  const doneTasks = tasks.filter(t => t.status === 'done')
  const filteredTasks = selectedCategory === 'pending' ? pendingTasks : doneTasks

  return (
    <div className="app-wrapper">
      
      <div 
        className={`sidebar-overlay ${isSidebarOpen ? 'visible' : ''}`} 
        onClick={() => setIsSidebarOpen(false)}
      ></div>

      <aside className={`sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <button className="btn-new-chat" onClick={handleNewChat}>
            <span>+</span> New Chat
          </button>
        </div>

        <nav className="sidebar-nav">
          <div style={{ marginBottom: '24px' }}>
             <p className="section-title">Conversations</p>
             {chats.length === 0 ? (
               <p style={{ color: '#565869', fontSize: '0.9rem', padding: '0 8px' }}>No threads yet.</p>
             ) : (
               chats.map(chat => (
                 <div 
                   key={chat.id} 
                   onClick={() => setCurrentChatId(chat.id)}
                   className={`sidebar-item ${currentChatId === chat.id ? 'active' : ''}`}
                 >
                   <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                   <span className="sidebar-item-text">{chat.title}</span>
                 </div>
               ))
             )}
          </div>

          <div style={{ marginBottom: '20px' }}>
            <p className="section-title">Tasks</p>
            <div 
              onClick={() => setSelectedCategory('pending')}
              className={`task-filter ${selectedCategory === 'pending' ? 'active' : ''}`}
            >
              <span>Active</span>
              <span className="task-filter-count">{pendingTasks.length}</span>
            </div>
            <div 
              onClick={() => setSelectedCategory('done')}
              className={`task-filter ${selectedCategory === 'done' ? 'active' : ''}`}
              style={{ marginTop: '4px' }}
            >
              <span>Done</span>
              <span className="task-filter-count">{doneTasks.length}</span>
            </div>
          </div>

          <div className="task-list">
             {filteredTasks.map(task => (
                <div key={task.id} className="task-card">
                  <div className="task-card-title">{task.title}</div>
                  <div className="task-card-footer">
                    <span>{task.reminder_time ? new Date(task.reminder_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'No time'}</span>
                    {task.status !== 'done' && (
                      <button className="btn-complete" onClick={() => handleCompleteTask(task.id)}>Complete</button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="status-indicator">
            <div className={`dot ${telegramId ? 'active' : 'inactive'}`}></div>
            <span>Telegram {telegramId ? 'Sync' : 'Offline'}</span>
            {!telegramId && <span className="status-link" onClick={generateCode}>Link</span>}
          </div>
        </div>
      </aside>

      <main className="chat-section">
        
        <header className="top-bar">
          <div className="top-bar-left">
            <button className="menu-toggle" onClick={() => setIsSidebarOpen(true)}>
               <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
            </button>
            <h2 className="dashboard-title">Dashboard</h2>
          </div>
          
          <div className="top-bar-right">
            <div className="user-info-pill">
              <img src={avatarUrl || `https://ui-avatars.com/api/?name=${userEmail}&background=6366f1&color=fff`} alt="user" className="user-avatar" />
              <span className="user-email-text">{userEmail}</span>
            </div>
            <button className="btn-logout-icon" onClick={logout} title="Sign out">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
            </button>
          </div>
        </header>

        <div className="messages-area">
          <div className="chat-container">
            {chatHistory.length === 0 && !isThinking && (
              <div className="empty-state">
                <h1>Hello</h1>
                <p>Welcome to your conversational dashboard.</p>
              </div>
            )}
            {chatHistory.map((msg, i) => (
              <div key={i} className={`message-row ${msg.role === 'user' ? 'user' : 'ai'}`}>
                <div className={`message-bubble ${msg.role === 'user' ? 'user' : 'ai'}`}>
                  {msg.content}
                </div>
              </div>
            ))}
            {isThinking && (
              <div className="thinking-indicator">
                <div className="thinking-text">Ceova is processing...</div>
              </div>
            )}
            <div ref={chatEndRef}></div>
          </div>
        </div>

        <div className="input-section">
          <div className="input-container">
            <form onSubmit={handleSendChat} className="chat-form">
              <input 
                type="text" 
                placeholder="Message Ceova..." 
                className="chat-input"
                value={chatInput} 
                onChange={(e) => setChatInput(e.target.value)} 
              />
              <button 
                type="submit" 
                className="btn-send"
                disabled={!chatInput || isThinking}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="19" x2="12" y2="5"></line>
                  <polyline points="5 12 12 5 19 12"></polyline>
                </svg>
              </button>
            </form>
          </div>
          <p className="input-disclaimer">Premium intelligence powered by Ceova Engine.</p>
        </div>

      </main>

    </div>
  )
}

// Export wrapped with ErrorBoundary
export default function SafeApp() {
  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  )
}
