import { dbRun, dbGet, dbAll } from '../config/db.js';

export const createMessage = async (text, chatId, userId) => {
  const result = await dbRun(
    'INSERT INTO messages (text, chat_id, user_id) VALUES (?, ?, ?)',
    [text, chatId, userId]
  );
  
  const message = await dbGet(
    `SELECT m.*, u.email as user_email FROM messages m 
     JOIN users u ON m.user_id = u.id WHERE m.id = ?`,
    [result.lastID]
  );
  
  return message;
};

export const getChatMessages = async (chatId) => {
  return await dbAll(
    `SELECT m.*, u.email as user_email FROM messages m 
     JOIN users u ON m.user_id = u.id WHERE m.chat_id = ? 
     ORDER BY m.created_at ASC`,
    [chatId]
  );
};

export const updateMessage = async (messageId, text, userId) => {
  const msg = await dbGet(
    'SELECT * FROM messages WHERE id = ? AND user_id = ?',
    [messageId, userId]
  );
  
  if (!msg) throw new Error('Message not found');
  
  await dbRun('UPDATE messages SET text = ? WHERE id = ?', [text, messageId]);
  
  return await dbGet(
    `SELECT m.*, u.email as user_email FROM messages m 
     JOIN users u ON m.user_id = u.id WHERE m.id = ?`,
    [messageId]
  );
};

export const deleteMessage = async (messageId, userId) => {
  const msg = await dbGet(
    'SELECT * FROM messages WHERE id = ? AND user_id = ?',
    [messageId, userId]
  );
  
  if (!msg) throw new Error('Message not found');
  
  await dbRun('DELETE FROM messages WHERE id = ?', [messageId]);
  return { message: 'Message deleted' };
};