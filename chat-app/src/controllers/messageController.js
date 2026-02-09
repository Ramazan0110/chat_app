import * as messageService from '../services/messageService.js';
import { broadcast } from '../utils/websocket.js';

export const createMessage = async (req, res, next) => {
  try {
    const message = await messageService.createMessage(
      req.body.text,
      req.params.chatId,
      req.userId
    );
    
    const wss = req.app.get('wss');
    if (wss) broadcast(wss, { type: 'new_message', message });
    
    res.status(201).json({ message: 'Message created', data: message });
  } catch (error) {
    res.status(500);
    next(error);
  }
};

export const getMessages = async (req, res, next) => {
  try {
    const messages = await messageService.getChatMessages(req.params.chatId);
    res.status(200).json({ messages });
  } catch (error) {
    res.status(500);
    next(error);
  }
};

export const updateMessage = async (req, res, next) => {
  try {
    const message = await messageService.updateMessage(req.params.id, req.body.text, req.userId);
    
    const wss = req.app.get('wss');
    if (wss) broadcast(wss, { type: 'update_message', message });
    
    res.status(200).json({ message: 'Message updated', data: message });
  } catch (error) {
    res.status(error.message === 'Message not found' ? 403 : 500);
    next(error);
  }
};

export const deleteMessage = async (req, res, next) => {
  try {
    const result = await messageService.deleteMessage(req.params.id, req.userId);
    
    const wss = req.app.get('wss');
    if (wss) broadcast(wss, { type: 'delete_message', messageId: req.params.id });
    
    res.status(200).json(result);
  } catch (error) {
    res.status(error.message === 'Message not found' ? 403 : 500);
    next(error);
  }
};