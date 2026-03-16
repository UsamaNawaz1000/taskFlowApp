import { supabase } from './supabase'
import { Category } from '../types'

export const categoryService = {
  async getCategories(): Promise<Category[]> {
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) throw new Error('No user logged in')

    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('user_id', userData.user.id)
      .order('name')

    if (error) throw error
    return data || []
  },

  async createCategory(name: string, color: string = '#007AFF'): Promise<Category> {
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) throw new Error('No user logged in')

    const { data, error } = await supabase
      .from('categories')
      .insert([{
        name,
        color,
        user_id: userData.user.id
      }])
      .select()
      .single()

    if (error) throw error
    return data
  },

  async updateCategory(id: number, updates: Partial<Category>): Promise<Category> {
    const { data, error } = await supabase
      .from('categories')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async deleteCategory(id: number): Promise<void> {
    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)

    if (error) throw error
  },

  async getTaskCategories(taskId: number): Promise<Category[]> {
    const { data, error } = await supabase
      .from('task_categories')
      .select('categories(*)')
      .eq('task_id', taskId)

    if (error) throw error
    return (data || []).map(item => item.categories as unknown as Category)
  },

  async addCategoryToTask(taskId: number, categoryId: number): Promise<void> {
    const { error } = await supabase
      .from('task_categories')
      .insert([{ task_id: taskId, category_id: categoryId }])

    if (error) throw error
  },

  async removeCategoryFromTask(taskId: number, categoryId: number): Promise<void> {
    const { error } = await supabase
      .from('task_categories')
      .delete()
      .eq('task_id', taskId)
      .eq('category_id', categoryId)

    if (error) throw error
  }
}