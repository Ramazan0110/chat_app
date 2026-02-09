import express from 'express';
import * as chatController from '../controllers/chatController.js';
import { protect } from '../middleware/auth.js';
import { validate, schemas } from '../middleware/validation.js';

const router = express.Router();

router.use(protect);

router.get('/', chatController.getChats);
router.post('/', validate(schemas.createChat), chatController.createChat);
router.get('/:id', chatController.getChat);
router.put('/:id', validate(schemas.updateChat), chatController.updateChat);
router.delete('/:id', chatController.deleteChat);

export default router;