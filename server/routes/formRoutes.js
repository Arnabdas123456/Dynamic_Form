import { Router } from 'express';
import {
  generateForm,
  getHealth,
  submitForm,
} from '../controllers/formController.js';

const router = Router();

router.get('/health', getHealth);
router.post('/generate', generateForm);
router.post('/submit', submitForm);

export default router;
