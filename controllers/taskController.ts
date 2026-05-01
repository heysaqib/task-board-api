import { Request, Response } from 'express';
import { z } from 'zod';
import Task from '../models/Task';

const taskSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  priority: z.enum(['low', 'medium', 'high']),
  status: z.enum(['todo', 'in-progress', 'done']),
  assignee: z.string().min(1, 'Assignee is required'),
});

const statusSchema = z.object({
  status: z.enum(['todo', 'in-progress', 'done']),
});

export const getTasks = async (req: Request, res: Response): Promise<void> => {
  try {
    const tasks = await Task.find().sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
};

export const createTask = async (req: Request, res: Response): Promise<void> => {
  try {
    const validatedData = taskSchema.parse(req.body);
    const newTask = new Task(validatedData);
    const savedTask = await newTask.save();
    
    // Broadcast creation immediately upon successful DB write
    req.app.locals.io.emit('task:created', savedTask);
    
    res.status(201).json(savedTask);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ errors: error.errors });
    } else {
      res.status(500).json({ error: 'Failed to create task' });
    }
  }
};

export const updateTaskStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const validatedData = statusSchema.parse(req.body);
    
    const updatedTask = await Task.findByIdAndUpdate(
      id,
      { status: validatedData.status },
      { new: true }
    );
    
    if (!updatedTask) {
       res.status(404).json({ error: 'Task not found' });
       return;
    }
    
    req.app.locals.io.emit('task:updated', updatedTask);
    
    res.json(updatedTask);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ errors: error.errors });
    } else {
      res.status(500).json({ error: 'Failed to update task' });
    }
  }
};

export const updateTask = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const validatedData = taskSchema.parse(req.body);
    
    const updatedTask = await Task.findByIdAndUpdate(
      id,
      validatedData,
      { new: true }
    );
    
    if (!updatedTask) {
       res.status(404).json({ error: 'Task not found' });
       return;
    }
    
    req.app.locals.io.emit('task:updated', updatedTask);
    
    res.json(updatedTask);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ errors: error.errors });
    } else {
      res.status(500).json({ error: 'Failed to update task' });
    }
  }
};

export const deleteTask = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const deletedTask = await Task.findByIdAndDelete(id);
    
    if (!deletedTask) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    
    req.app.locals.io.emit('task:deleted', id);
    
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete task' });
  }
};
