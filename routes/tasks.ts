import { Router } from 'express';
import { getTasks, createTask, updateTaskStatus, deleteTask, updateTask } from '../controllers/taskController';

const router = Router();

router.get('/', getTasks);
router.post('/', createTask);
router.patch('/:id/status', updateTaskStatus);
router.patch('/:id', updateTask);
router.delete('/:id', deleteTask);

export default router;
