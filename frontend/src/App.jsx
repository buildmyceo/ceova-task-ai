import { useState, useEffect, useRef } from 'react'
import { supabase } from './supabaseClient'
import './App.css'

function App() {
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
        const response = await fetch('http://localhost:3000/create-user', {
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
      const response = await fetch(`http://localhost:3000/user/${id}`)
      const data = await response.json()
      if (data.telegram_id) setTelegramId(data.telegram_id)
    } catch (error) {
      console.error('Error fetching user status:', error)
    }
  }

  const fetchTasks = async () => {
    try {
      const response = await fetch(`http://localhost:3000/tasks/${backendUserId}`)
      const result = await response.json()
      if (result.data) setTasks(result.data)
    } catch (error) {
      console.error('Error fetching tasks:', error)
    }
  }

  const fetchUserChats = async () => {
    try {
      const response = await fetch(`http://localhost:3000/chats/${backendUserId}`)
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
      const response = await fetch(`http://localhost:3000/messages/chat/${chatId}`)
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
      const response = await fetch('http://localhost:3000/chats', {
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
      await fetch('http://localhost:3000/complete-task', {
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

      const response = await fetch('http://localhost:3000/chat', {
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
      const response = await fetch('http://localhost:3000/generate-code', {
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
    return <div className="loader-container">Loading AI Assistant...</div>
  }

  if (!userEmail) {
    return (
      <div className="auth-container">
        <h1>Task AI</h1>
        <p>Your conversational productivity engine. Managed tasks and memories in one place.</p>
        <button onClick={login} className="btn-login">Sign in with Google</button>
      </div>
    )
  }

  const pendingTasks = tasks.filter(t => t.status === 'pending')
  const doneTasks = tasks.filter(t => t.status === 'done')
  const filteredTasks = selectedCategory === 'pending' ? pendingTasks : doneTasks

  return (
    <div className="app-wrapper">
      
      {/* Sidebar Overlay (Mobile Only) */}
      <div 
        className={`sidebar-overlay ${isSidebarOpen ? 'visible' : ''}`} 
        onClick={() => setIsSidebarOpen(false)}
      ></div>

      {/* Sidebar */}
      <aside className={`sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <button className="btn-new-chat" onClick={handleNewChat}>
            <span style={{ fontSize: '1.2rem' }}>+</span> New Chat
          </button>
          {/* Close button for mobile sidebar */}
          <button className="menu-toggle" onClick={() => setIsSidebarOpen(false)} style={{ display: 'none' }}>
             <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>

        <nav className="sidebar-nav">
          <div style={{ marginBottom: '24px' }}>
             <p className="section-title">Conversations</p>
             {chats.length === 0 ? (
               <p style={{ color: '#565869', fontSize: '0.9rem' }}>No threads yet.</p>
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
            Telegram {telegramId ? 'Sync Active' : 'Offline'}
            {!telegramId && <span className="status-link" onClick={generateCode}>Link</span>}
          </div>
          <div className="user-profile">
             <div className="user-email">{userEmail}</div>
             <button className="btn-logout" onClick={logout}>Sign out</button>
          </div>
        </div>
      </aside>

      {/* Chat Section */}
      <main className="chat-section">
        
        {/* Mobile Header */}
        <header className="mobile-header">
           <button className="menu-toggle" onClick={() => setIsSidebarOpen(true)}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
           </button>
           <h2 className="mobile-title">Task AI</h2>
           <button className="menu-toggle" onClick={handleNewChat}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
           </button>
        </header>

        {/* Messages List */}
        <div className="messages-area">
          <div className="chat-container">
            {chatHistory.length === 0 && !isThinking && (
              <div className="empty-state">
                <h1>Hello, User</h1>
                <p>Welcome to your completely stable dashboard.</p>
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
                <div className="thinking-text">Thinking...</div>
              </div>
            )}
            <div ref={chatEndRef}></div>
          </div>
        </div>

        {/* Input Area */}
        <div className="input-section">
          <div className="input-container">
            <form onSubmit={handleSendChat} style={{ position: 'relative' }}>
              <input 
                type="text" 
                placeholder="Message Task AI..." 
                className="chat-input"
                value={chatInput} 
                onChange={(e) => setChatInput(e.target.value)} 
              />
              <button 
                type="submit" 
                className="btn-send"
                disabled={!chatInput || isThinking}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={isThinking ? '#8e8ea0' : '#000'} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="19" x2="12" y2="5"></line>
                  <polyline points="5 12 12 5 19 12"></polyline>
                </svg>
              </button>
            </form>
            <p className="input-disclaimer">Task AI memory and context isolation active.</p>
          </div>
        </div>

      </main>

    </div>
  )
}

export default App
