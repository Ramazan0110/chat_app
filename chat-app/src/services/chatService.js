import { dbRun, dbGet, dbAll } from '../config/db.js';

export const createChat = async (name, userId) => {
  const result = await dbRun(
    'INSERT INTO chats (name, user_id) VALUES (?, ?)',
    [name, userId]
  );
  
  const chat = await dbGet(
    'SELECT c.*, u.email as owner_email FROM chats c JOIN users u ON c.user_id = u.id WHERE c.id = ?',
    [result.lastID]
  );
  
  return chat;
};

export const getUserChats = async (userId) => {
  return await dbAll(
    'SELECT c.*, u.email as owner_email FROM chats c JOIN users u ON c.user_id = u.id ORDER BY c.created_at DESC'
  );
};

export const getChatById = async (chatId) => {
  const chat = await dbGet(
    'SELECT c.*, u.email as owner_email FROM chats c JOIN users u ON c.user_id = u.id WHERE c.id = ?',
    [chatId]
  );
  if (!chat) throw new Error('Chat not found');
  return chat;
};

export const updateChat = async (chatId, name, userId) => {
  const chat = await getChatById(chatId);
  
  if (chat.user_id !== userId) {
    throw new Error('Only owner can edit this chat');
  }
  
  await dbRun('UPDATE chats SET name = ? WHERE id = ?', [name, chatId]);
  return await dbGet(
    'SELECT c.*, u.email as owner_email FROM chats c JOIN users u ON c.user_id = u.id WHERE c.id = ?',
    [chatId]
  );
};

export const deleteChat = async (chatId, userId) => {
  const chat = await getChatById(chatId);
  
  if (chat.user_id !== userId) {
    throw new Error('Only owner can delete this chat');
  }
  
  await dbRun('DELETE FROM chats WHERE id = ?', [chatId]);
  return { message: 'Chat deleted' };
};