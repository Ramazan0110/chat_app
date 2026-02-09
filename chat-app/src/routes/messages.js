import express from 'express';
import * as messageController from '../controllers/messageController.js';
import { protect } from '../middleware/auth.js';
import { validate, schemas } from '../middleware/validation.js';

const router = express.Router();

router.use(protect);

router.get('/chats/:chatId/messages', messageController.getMessages);
router.post('/chats/:chatId/messages', validate(schemas.createMessage), messageController.createMessage);
router.put('/:id', validate(schemas.updateMessage), messageController.updateMessage);
router.delete('/:id', messageController.deleteMessage);

export default router;