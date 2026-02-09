// State
let token = localStorage.getItem('token');
let currentUser = null;
let currentChatId = null;
let ws = null;
let reconnectInterval = null;

const API_URL = window.location.origin;
const WS_URL = `ws://${window.location.host}`;

// DOM Elements
const authScreen = document.getElementById('auth-screen');
const chatScreen = document.getElementById('chat-screen');
const authForm = document.getElementById('auth-form');
const authError = document.getElementById('auth-error');
const chatsList = document.getElementById('chats-list');
const messagesContainer = document.getElementById('messages-container');
const messageForm = document.getElementById('message-form');
const messageInput = document.getElementById('message-input');
const createChatBtn = document.getElementById('create-chat-btn');
const newChatName = document.getElementById('new-chat-name');
const logoutBtn = document.getElementById('logout-btn');
const noChatSelected = document.getElementById('no-chat-selected');
const chatArea = document.getElementById('chat-area');
const currentChatName = document.getElementById('current-chat-name');
const chatAvatarLetter = document.getElementById('chat-avatar-letter');
const deleteChatBtn = document.getElementById('delete-chat-btn');
const wsStatus = document.getElementById('ws-status');

// Unified Auth Form (Login OR Register)
authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('auth-email').value.trim();
    const password = document.getElementById('auth-password').value;

    if (!email || !password) {
        showError('Please fill in all fields');
        return;
    }

    // Try login first
    try {
        const loginRes = await fetch(`${API_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (loginRes.ok) {
            const data = await loginRes.json();
            token = data.user.token;
            currentUser = data.user;
            localStorage.setItem('token', token);
            showChatScreen();
            return;
        }

        // Login failed, try register
        const registerRes = await fetch(`${API_URL}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await registerRes.json();

        if (!registerRes.ok) {
            throw new Error(data.error || 'Authentication failed');
        }

        token = data.user.token;
        currentUser = data.user;
        localStorage.setItem('token', token);
        showChatScreen();
    } catch (error) {
        showError(error.message || 'Connection error');
    }
});

// Logout
logoutBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('token');
        token = null;
        currentUser = null;
        currentChatId = null;
        
        if (ws) {
            ws.close();
            ws = null;
        }

        authScreen.classList.add('active');
        chatScreen.classList.remove('active');
        location.reload();
    }
});

// Create Chat
createChatBtn.addEventListener('click', async () => {
    const name = newChatName.value.trim();
    if (!name) {
        alert('Please enter chat name');
        return;
    }

    try {
        const res = await fetch(`${API_URL}/api/chats`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ name })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error);

        newChatName.value = '';
        await loadChats();
        
        // Select the new chat automatically
        if (data.chat && data.chat.id) {
            selectChat(data.chat.id, data.chat.name);
        }
    } catch (error) {
        alert('Failed to create chat: ' + error.message);
    }
});

// Delete Chat
deleteChatBtn.addEventListener('click', async () => {
    if (!currentChatId) return;
    if (!confirm('Delete this chat? All messages will be lost.')) return;

    try {
        const res = await fetch(`${API_URL}/api/chats/${currentChatId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!res.ok) {
            const data = await res.json();
            throw new Error(data.error);
        }

        currentChatId = null;
        showNoChat();
        loadChats();
    } catch (error) {
        alert(error.message);
    }
});

// Send Message
messageForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const text = messageInput.value.trim();
    if (!text || !currentChatId) return;

    try {
        const res = await fetch(`${API_URL}/api/messages/chats/${currentChatId}/messages`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ text })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error);

        messageInput.value = '';
        
        // Message will appear via WebSocket broadcast
        // But if WebSocket is slow, add it manually
        setTimeout(() => {
            if (!document.querySelector(`[data-message-id="${data.data.id}"]`)) {
                addMessageToUI(data.data);
                messagesContainer.scrollTop = messagesContainer.scrollHeight;
            }
        }, 500);
    } catch (error) {
        alert(error.message);
    }
});

// Load Chats
async function loadChats() {
    try {
        const res = await fetch(`${API_URL}/api/chats`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error);

        renderChats(data.chats);
    } catch (error) {
        console.error('Failed to load chats:', error);
    }
}

// Render Chats
function renderChats(chats) {
    const currentScroll = chatsList.scrollTop;
    chatsList.innerHTML = '';

    if (chats.length === 0) {
        chatsList.innerHTML = '<div style="padding: 40px 20px; text-align: center; color: var(--text-secondary);">No chats yet<br>Create your first chat!</div>';
        return;
    }

    chats.forEach(chat => {
        const div = document.createElement('div');
        div.className = 'chat-item';
        if (chat.id === currentChatId) div.classList.add('active');
        
        const initial = chat.name.charAt(0).toUpperCase();
        const colors = ['#2AABEE', '#FF6B6B', '#4ECDC4', '#45B7D1', '#F7DC6F', '#BB8FCE'];
        const color = colors[chat.id % colors.length];
        
        div.innerHTML = `
            <div class="chat-item-avatar" style="background: ${color}">
                ${initial}
            </div>
            <div class="chat-item-info">
                <h4>${escapeHtml(chat.name)}</h4>
                <p>Created by ${escapeHtml(chat.owner_email || 'Unknown')}</p>
            </div>
        `;
        
        div.addEventListener('click', () => selectChat(chat.id, chat.name));
        chatsList.appendChild(div);
    });
    
    chatsList.scrollTop = currentScroll;
}

// Select Chat
async function selectChat(chatId, chatName) {
    currentChatId = chatId;
    currentChatName.textContent = chatName;
    chatAvatarLetter.textContent = chatName.charAt(0).toUpperCase();
    
    noChatSelected.style.display = 'none';
    chatArea.style.display = 'flex';

    document.querySelectorAll('.chat-item').forEach(item => {
        item.classList.remove('active');
    });
    
    const activeChat = Array.from(document.querySelectorAll('.chat-item')).find(
        item => item.querySelector('h4').textContent === chatName
    );
    if (activeChat) activeChat.classList.add('active');

    await loadMessages();
}

// Load Messages
async function loadMessages() {
    if (!currentChatId) return;
    
    try {
        const res = await fetch(`${API_URL}/api/messages/chats/${currentChatId}/messages`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error);

        renderMessages(data.messages);
    } catch (error) {
        console.error('Failed to load messages:', error);
    }
}

// Render Messages
function renderMessages(messages) {
    messagesContainer.innerHTML = '';

    messages.forEach(msg => {
        addMessageToUI(msg);
    });

    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Add Message to UI
function addMessageToUI(msg) {
    // Check if message already exists
    if (document.querySelector(`[data-message-id="${msg.id}"]`)) {
        return;
    }

    const div = document.createElement('div');
    div.className = 'message';
    div.dataset.messageId = msg.id;
    
    const isOwn = msg.user_id === currentUser.userId;
    if (isOwn) div.classList.add('own');

    const time = new Date(msg.created_at).toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    
    div.innerHTML = `
        <div class="message-bubble">
            ${!isOwn ? `<div class="message-sender">${escapeHtml(msg.user_email)}</div>` : ''}
            <div class="message-text">${escapeHtml(msg.text)}</div>
            <div class="message-time">${time}</div>
            ${isOwn ? `
                <div class="message-actions">
                    <button onclick="editMessage(${msg.id}, \`${escapeHtml(msg.text).replace(/`/g, '\\`')}\`)">Edit</button>
                    <button onclick="deleteMessage(${msg.id})">Delete</button>
                </div>
            ` : ''}
        </div>
    `;

    messagesContainer.appendChild(div);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Edit Message
window.editMessage = async function(messageId, currentText) {
    const newText = prompt('Edit message:', currentText);
    if (!newText || newText === currentText) return;

    try {
        const res = await fetch(`${API_URL}/api/messages/${messageId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ text: newText })
        });

        if (!res.ok) {
            const data = await res.json();
            throw new Error(data.error);
        }
        
        // Will update via WebSocket
    } catch (error) {
        alert(error.message);
    }
};

// Delete Message
window.deleteMessage = async function(messageId) {
    if (!confirm('Delete this message?')) return;

    try {
        const res = await fetch(`${API_URL}/api/messages/${messageId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!res.ok) {
            const data = await res.json();
            throw new Error(data.error);
        }
        
        // Will remove via WebSocket
    } catch (error) {
        alert(error.message);
    }
};

// WebSocket Connection
function connectWebSocket() {
    if (ws && ws.readyState === WebSocket.OPEN) {
        return;
    }

    try {
        ws = new WebSocket(WS_URL);

        ws.onopen = () => {
            console.log('✅ WebSocket connected');
            wsStatus.className = 'ws-status connected';
            wsStatus.querySelector('.status-text').textContent = 'Connected';
            
            if (reconnectInterval) {
                clearInterval(reconnectInterval);
                reconnectInterval = null;
            }
        };

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                console.log('📨 WebSocket message:', data);
                
                if (data.type === 'new_message') {
                    // Add message only if it's in current chat
                    if (data.message && data.message.chat_id === currentChatId) {
                        addMessageToUI(data.message);
                    }
                    // Refresh chat list to show activity
                    loadChats();
                } else if (data.type === 'update_message') {
                    if (data.message && data.message.chat_id === currentChatId) {
                        loadMessages();
                    }
                } else if (data.type === 'delete_message') {
                    const msgEl = document.querySelector(`[data-message-id="${data.messageId}"]`);
                    if (msgEl) {
                        msgEl.style.opacity = '0';
                        setTimeout(() => msgEl.remove(), 200);
                    }
                } else if (data.type === 'chat_created' || data.type === 'chat_deleted') {
                    loadChats();
                }
            } catch (error) {
                console.error('❌ WebSocket parse error:', error);
            }
        };

        ws.onclose = () => {
            console.log('🔌 WebSocket disconnected');
            wsStatus.className = 'ws-status disconnected';
            wsStatus.querySelector('.status-text').textContent = 'Reconnecting...';
            
            ws = null;
            
            // Reconnect after 3 seconds
            if (!reconnectInterval) {
                reconnectInterval = setInterval(() => {
                    console.log('🔄 Attempting to reconnect...');
                    connectWebSocket();
                }, 3000);
            }
        };

        ws.onerror = (error) => {
            console.error('❌ WebSocket error:', error);
            ws.close();
        };
    } catch (error) {
        console.error('❌ WebSocket connection error:', error);
    }
}

// Show Chat Screen
function showChatScreen() {
    authScreen.classList.remove('active');
    chatScreen.classList.add('active');
    
    loadChats();
    connectWebSocket();
    
    // Refresh chats every 10 seconds
    setInterval(() => {
        if (token && chatScreen.classList.contains('active')) {
            loadChats();
        }
    }, 10000);
}

// Show No Chat
function showNoChat() {
    noChatSelected.style.display = 'flex';
    chatArea.style.display = 'none';
}

// Show Error
function showError(message) {
    authError.textContent = message;
    authError.classList.add('show');
    setTimeout(() => {
        authError.classList.remove('show');
    }, 5000);
}

// Initialize - DON'T auto-login
if (token) {
    // Verify token is valid
    fetch(`${API_URL}/api/chats`, {
        headers: { 'Authorization': `Bearer ${token}` }
    }).then(res => {
        if (res.ok) {
            return res.json();
        } else {
            throw new Error('Invalid token');
        }
    }).then(() => {
        // Token is valid, get user info
        currentUser = { token };
        showChatScreen();
    }).catch(() => {
        // Token invalid, clear and show login
        localStorage.removeItem('token');
        token = null;
        authScreen.classList.add('active');
    });
} else {
    // No token, show login screen
    authScreen.classList.add('active');
}