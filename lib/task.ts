import { supabase } from './supabase'
import { Task, TaskWithProfile } from '../types'

export const taskService = {
  // Get all tasks for the current user
  async getTasks(): Promise<TaskWithProfile[]> {
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) throw new Error('No user logged in')

    console.log('Fetching tasks for user:', userData.user.id)

    // Get tasks
    const { data: tasks, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', userData.user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching tasks:', error)
      throw error
    }

    console.log('Raw tasks:', tasks)

    // Get categories for each task
    const tasksWithCategories = await Promise.all(
      (tasks || []).map(async (task) => {
        console.log('Fetching categories for task:', task.id)
        
        // Get categories for this task - FIXED QUERY
        const { data: taskCategories, error: catError } = await supabase
          .from('task_categories')
          .select(`
            category_id,
            categories (
              id,
              name,
              color,
              user_id,
              created_at
            )
          `)
          .eq('task_id', task.id)

        if (catError) {
          console.error('Error fetching categories for task', task.id, ':', catError)
          return {
            ...task,
            categories: []
          }
        }

        console.log('Task categories raw data:', taskCategories)

        // Extract categories from the response
        const categories = taskCategories
          ?.map(tc => tc.categories)
          .filter(cat => cat !== null) || []

        console.log('Processed categories for task', task.id, ':', categories)

        return {
          ...task,
          categories: categories
        }
      })
    )

    console.log('Final tasks with categories:', tasksWithCategories)
    return tasksWithCategories || []
  },

  // Create a new task
  async createTask(task: Partial<Task> & { categoryIds?: number[] }) {
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) throw new Error('No user logged in')

    console.log('Creating task with categories:', task.categoryIds)

    // First insert the task
    const { data: newTask, error: taskError } = await supabase
      .from('tasks')
      .insert([{
        title: task.title,
        description: task.description,
        status: task.status || 'pending',
        user_id: userData.user.id,
        due_date: task.due_date
      }])
      .select()
      .single()

    if (taskError) {
      console.error('Error creating task:', taskError)
      throw taskError
    }

    console.log('Task created:', newTask)

    // Add categories if any were selected
    if (task.categoryIds && task.categoryIds.length > 0 && newTask) {
      console.log('Adding categories to task:', task.categoryIds)
      
      const categoryInserts = task.categoryIds.map(categoryId => ({
        task_id: newTask.id,
        category_id: categoryId
      }))

      const { error: categoryError, data: insertedData } = await supabase
        .from('task_categories')
        .insert(categoryInserts)
        .select()

      if (categoryError) {
        console.error('Error adding categories:', categoryError)
        // Don't throw - task was created, categories are optional
      } else {
        console.log('Categories added successfully:', insertedData)
      }
    }

    // Fetch the complete task with categories to return
    const { data: completeTask } = await supabase
      .from('tasks')
      .select(`
        *,
        categories:task_categories(
          categories(
            id,
            name,
            color,
            user_id,
            created_at
          )
        )
      `)
      .eq('id', newTask.id)
      .single()

    console.log('Returning complete task:', completeTask)
    return completeTask || newTask
  },

  // Update a task
  async updateTask(id: number, updates: Partial<Task> & { categoryIds?: number[] }) {
    console.log('Updating task:', id, 'with updates:', updates)

    // Update task details
    const { data: updatedTask, error: updateError } = await supabase
      .from('tasks')
      .update({
        title: updates.title,
        description: updates.description,
        status: updates.status,
        due_date: updates.due_date
      })
      .eq('id', id)
      .select()
      .single()

    if (updateError) {
      console.error('Error updating task:', updateError)
      throw updateError
    }

    // Update categories if provided
    if (updates.categoryIds) {
      console.log('Updating categories for task:', id, 'with:', updates.categoryIds)
      
      // First remove all existing categories
      const { error: deleteError } = await supabase
        .from('task_categories')
        .delete()
        .eq('task_id', id)

      if (deleteError) {
        console.error('Error removing old categories:', deleteError)
      }

      // Then add new categories
      if (updates.categoryIds.length > 0) {
        const categoryInserts = updates.categoryIds.map(categoryId => ({
          task_id: id,
          category_id: categoryId
        }))

        const { error: insertError } = await supabase
          .from('task_categories')
          .insert(categoryInserts)

        if (insertError) {
          console.error('Error adding new categories:', insertError)
        }
      }
    }

    // Fetch the complete task with categories to return
    const { data: completeTask } = await supabase
      .from('tasks')
      .select(`
        *,
        categories:task_categories(
          categories(
            id,
            name,
            color,
            user_id,
            created_at
          )
        )
      `)
      .eq('id', id)
      .single()

    console.log('Task updated successfully:', completeTask)
    return completeTask || updatedTask
  },

  // Delete a task
  async deleteTask(id: number) {
    console.log('Deleting task:', id)

    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Error deleting task:', error)
      throw error
    }

    console.log('Task deleted successfully')
    return true
  },

  // Get tasks shared with me
  async getSharedTasks(): Promise<TaskWithProfile[]> {
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) throw new Error('No user logged in')

    console.log('Fetching shared tasks for user:', userData.user.id)

    const { data, error } = await supabase
      .from('shared_tasks')
      .select(`
        task_id,
        permission,
        tasks (
          *,
          categories:task_categories(
            categories(
              id,
              name,
              color,
              user_id,
              created_at
            )
          )
        )
      `)
      .eq('shared_with_user_id', userData.user.id)

    if (error) {
      console.error('Error fetching shared tasks:', error)
      return []
    }

    console.log('Raw shared tasks data:', data)

    // Extract and transform tasks from the response
    const tasks = (data || [])
      .map(item => {
        const rawTask = Array.isArray(item.tasks) ? item.tasks[0] : item.tasks
        if (rawTask && rawTask.user_id !== userData.user.id) {
          // Transform categories format
          const categories = rawTask.categories
            ?.map((tc: any) => tc.categories)
            .filter((cat: any) => cat !== null) || []

          return {
            ...rawTask,
            categories
          } as TaskWithProfile
        }
        return null
      })
      .filter((task): task is TaskWithProfile => task !== null)

    console.log('Processed shared tasks:', tasks)
    return tasks
  },

  // Share a task with another user
  async shareTask(taskId: number, sharedWithUserId: string, permission: 'view' | 'edit' = 'view') {
    console.log('Sharing task:', taskId, 'with user:', sharedWithUserId)

    const { data, error } = await supabase
      .from('shared_tasks')
      .insert([{
        task_id: taskId,
        shared_with_user_id: sharedWithUserId,
        permission
      }])
      .select()

    if (error) {
      console.error('Error sharing task:', error)
      throw error
    }

    console.log('Task shared successfully:', data)
    return data
  },

  // Subscribe to task changes (for real-time updates)
  subscribeToTasks(callback: (payload: any) => void) {
    console.log('Setting up real-time subscription...')
    
    return supabase
      .channel('tasks-channel')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks'
        },
        (payload) => {
          console.log('Real-time event received:', payload)
          callback(payload)
        }
      )
      .subscribe((status) => {
        console.log('Subscription status:', status)
      })
  },

  // Get a single task by ID with categories
  async getTaskById(id: number): Promise<TaskWithProfile | null> {
    console.log('Fetching task by id:', id)

    const { data, error } = await supabase
      .from('tasks')
      .select(`
        *,
        categories:task_categories(
          categories(
            id,
            name,
            color,
            user_id,
            created_at
          )
        )
      `)
      .eq('id', id)
      .single()

    if (error) {
      console.error('Error fetching task:', error)
      return null
    }

    if (data) {
      // Transform categories format
      const categories = data.categories
        ?.map((tc: any) => tc.categories)
        .filter((cat: any) => cat !== null) || []
      
      return {
        ...data,
        categories
      }
    }

    return null
  }
}