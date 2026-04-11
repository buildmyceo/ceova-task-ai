import { useState, useEffect, useRef } from 'react'
import { supabase } from './supabaseClient'
import './App.css'

function App() {
  const BASE_URL = import.meta.env.VITE_API_URL || '/api'
  const [userEmail, setUserEmail] = useState(null)
  const [backendUserId, setBackendUserId] = useState(null)
  const [telegramId, setTelegramId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [connectCode, setConnectCode] = useState(null)

  // Sidebar task state
  const [tasks, setTasks] = useState([])
  const [selectedCategory, setSelectedCategory] = useState('pending') // pending, today, done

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
    checkUser()
  }, [])

  useEffect(() => {
    if (backendUserId) {
      fetchTasks()
      fetchUserChats()
    }
  }, [backendUserId])

  useEffect(() => {
    if (currentChatId) {
      fetchThreadHistory(currentChatId)
      setIsSidebarOpen(false) // Auto-close on mobile when selecting chat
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

  const checkUser = async () => {
    try {
      const { data } = await supabase.auth.getSession()
      const user = data.session?.user

      if (user) {
        setUserEmail(user.email)
        const response = await fetch(`${BASE_URL}/create-user`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ auth_id: user.id, email: user.email }),
        })
        const result = await response.json()
        if (result.user) {
          setBackendUserId(result.user.id)
          fetchUserStatus(result.user.id)
        }
      }
    } catch (error) {
      console.error('Auth error:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchUserStatus = async (id) => {
    try {
      const response = await fetch(`${BASE_URL}/user/${id}`)
      const data = await response.json()
      if (data.telegram_id) setTelegramId(data.telegram_id)
    } catch (error) {
      console.error('Error fetching user status:', error)
    }
  }

  const fetchTasks = async () => {
    try {
      const response = await fetch(`${BASE_URL}/tasks/${backendUserId}`)
      const result = await response.json()
      if (result.data) setTasks(result.data)
    } catch (error) {
      console.error('Error fetching tasks:', error)
    }
  }

  const fetchUserChats = async () => {
    try {
      const response = await fetch(`${BASE_URL}/chats/${backendUserId}`)
      const data = await response.json()
      if (data.chats) {
        setChats(data.chats)
        if (data.chats.length > 0 && !currentChatId) {
          setCurrentChatId(data.chats[0].id)
        }
      }
    } catch (error) {
      console.error('Error fetching chats:', error)
    }
  }

  const fetchThreadHistory = async (chatId) => {
    try {
      const response = await fetch(`${BASE_URL}/messages/chat/${chatId}`)
      const data = await response.json()
      if (data.messages) {
        setChatHistory(data.messages)
      }
    } catch (error) {
      console.error('Error fetching thread history:', error)
    }
  }

  const handleNewChat = async () => {
    try {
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
      console.error('Error creating chat:', error)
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
      console.error('Error completing task:', error)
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
      if (data.reply) {
        setChatHistory(prev => [...prev, { role: 'ai', content: data.reply }])
        if (data.intent === 'add_task' || data.intent === 'get_tasks') fetchTasks()
        fetchUserChats()
      }
    } catch (error) {
      setChatHistory(prev => [...prev, { role: 'ai', content: `Error: ${error.message}` }])
    } finally {
      setIsThinking(false)
    }
  }

  const generateCode = async () => {
    try {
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
      console.error('Error generating code:', error)
    }
  }

  const login = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin }
    })
  }

  const logout = async () => {
    await supabase.auth.signOut()
    setUserEmail(null)
    setBackendUserId(null)
    setChats([])
    setCurrentChatId(null)
    setChatHistory([])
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
            <span>Telegram {telegramId ? 'Sync Active' : 'Offline'}</span>
            {!telegramId && <span className="status-link" onClick={generateCode}>Link Bot</span>}
          </div>
          <div className="user-profile">
             <div className="user-email">{userEmail}</div>
             <button className="btn-logout" onClick={logout}>Sign out</button>
          </div>
        </div>
      </aside>

      <main className="chat-section">
        
        <header className="mobile-header">
           <button className="menu-toggle" onClick={() => setIsSidebarOpen(true)}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
           </button>
           <h2 className="mobile-title">Ceova</h2>
           <button className="menu-toggle" onClick={handleNewChat}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
           </button>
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

export default App
