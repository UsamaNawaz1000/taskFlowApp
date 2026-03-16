export type Profile = {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  created_at: string
}

export type Category = {
  id: number
  name: string
  color: string
  user_id: string
  created_at: string
}

export type TaskWithProfile = Task & {
  profiles?: Profile
}

export type SharedTask = {
  id: number
  task_id: number
  shared_with_user_id: string
  permission: 'view' | 'edit'
  created_at: string
}
export type Task = {
  id: number
  title: string
  description: string | null
  status: 'pending' | 'in_progress' | 'completed'
  user_id: string
  due_date: string | null
  created_at: string
  updated_at: string
  categories?: Category[]
  shared?: boolean // 👈 Add this line
}