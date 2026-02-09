import * as chatService from '../services/chatService.js';

export const createChat = async (req, res, next) => {
  try {
    const chat = await chatService.createChat(req.body.name, req.userId);
    res.status(201).json({ message: 'Chat created', chat });
  } catch (error) {
    res.status(500);
    next(error);
  }
};

export const getChats = async (req, res, next) => {
  try {
    const chats = await chatService.getUserChats(req.userId);
    res.status(200).json({ chats });
  } catch (error) {
    res.status(500);
    next(error);
  }
};

export const getChat = async (req, res, next) => {
  try {
    const chat = await chatService.getChatById(req.params.id);
    res.status(200).json({ chat });
  } catch (error) {
    res.status(error.message === 'Chat not found' ? 404 : 500);
    next(error);
  }
};

export const updateChat = async (req, res, next) => {
  try {
    const chat = await chatService.updateChat(req.params.id, req.body.name, req.userId);
    res.status(200).json({ message: 'Chat updated', chat });
  } catch (error) {
    res.status(error.message === 'Only owner can edit this chat' ? 403 : 500);
    next(error);
  }
};

export const deleteChat = async (req, res, next) => {
  try {
    const result = await chatService.deleteChat(req.params.id, req.userId);
    res.status(200).json(result);
  } catch (error) {
    res.status(error.message === 'Only owner can delete this chat' ? 403 : 500);
    next(error);
  }
};