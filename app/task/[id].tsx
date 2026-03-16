import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import Icon from 'react-native-vector-icons/MaterialIcons'
import { supabase } from '../../lib/supabase'
import { taskService } from '../../lib/task'
import ShareTaskModal from '../../components/SharedTaskModal'
import { Task } from '../../types'

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams()
  const [task, setTask] = useState<Task | null>(null)
  const [loading, setLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [editedTitle, setEditedTitle] = useState('')
  const [editedDescription, setEditedDescription] = useState('')
  const [shareModalVisible, setShareModalVisible] = useState(false)

  useEffect(() => {
    loadTask()
  }, [id])

  const loadTask = async () => {
    try {
      const taskData = await taskService.getTaskById(Number(id))
      setTask(taskData)
      if (taskData) {
        setEditedTitle(taskData.title)
        setEditedDescription(taskData.description || '')
      }
    } catch (error: any) {
      Alert.alert('Error', 'Failed to load task: ' + error.message)
      router.back()
    } finally {
      setLoading(false)
    }
  }

  const handleUpdate = async () => {
    if (!editedTitle.trim()) {
      Alert.alert('Error', 'Title cannot be empty')
      return
    }

    try {
      const updated = await taskService.updateTask(Number(id), {
        title: editedTitle.trim(),
        description: editedDescription.trim() || null,
      })
      setTask(updated)
      setIsEditing(false)
      Alert.alert('Success', 'Task updated successfully')
    } catch (error: any) {
      Alert.alert('Error', 'Failed to update task: ' + error.message)
    }
  }

  const handleDelete = () => {
    Alert.alert(
      'Delete Task',
      'Are you sure you want to delete this task?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await taskService.deleteTask(Number(id))
              Alert.alert('Success', 'Task deleted successfully')
              router.back()
            } catch (error: any) {
              Alert.alert('Error', 'Failed to delete task: ' + error.message)
            }
          },
        },
      ]
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return '#4CAF50'
      case 'in_progress': return '#FF9800'
      default: return '#9E9E9E'
    }
  }

  const getNextStatus = (current: string) => {
    switch (current) {
      case 'pending': return 'in_progress'
      case 'in_progress': return 'completed'
      case 'completed': return 'pending'
      default: return 'pending'
    }
  }

  const handleStatusChange = async () => {
    if (!task) return
    const nextStatus = getNextStatus(task.status)
    try {
      const updated = await taskService.updateTask(task.id, { status: nextStatus as any })
      setTask(updated)
    } catch (error: any) {
      Alert.alert('Error', 'Failed to update status: ' + error.message)
    }
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    )
  }

  if (!task) return null

  return (
    <>
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Icon name="arrow-back" size={24} color="#007AFF" />
          </TouchableOpacity>
          <View style={styles.headerActions}>
            <TouchableOpacity 
              onPress={() => setShareModalVisible(true)} 
              style={styles.shareButton}
            >
              <Icon name="share" size={24} color="#007AFF" />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleDelete} style={styles.deleteButton}>
              <Icon name="delete" size={24} color="#FF3B30" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.statusSection}>
            <TouchableOpacity 
              style={[styles.statusBadge, { backgroundColor: getStatusColor(task.status) }]}
              onPress={handleStatusChange}
            >
              <Icon 
                name={task.status === 'completed' ? 'check-circle' : 'pending'} 
                size={20} 
                color="#fff" 
              />
              <Text style={styles.statusText}>
                {task.status.replace('_', ' ').toUpperCase()}
              </Text>
              <Icon name="edit" size={16} color="#fff" style={styles.statusEditIcon} />
            </TouchableOpacity>
            <Text style={styles.tapHint}>Tap to change status</Text>
          </View>

          {isEditing ? (
            <View style={styles.editSection}>
              <TextInput
                style={styles.titleInput}
                value={editedTitle}
                onChangeText={setEditedTitle}
                placeholder="Task title"
              />
              <TextInput
                style={styles.descriptionInput}
                value={editedDescription}
                onChangeText={setEditedDescription}
                placeholder="Task description"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
              <View style={styles.editButtons}>
                <TouchableOpacity 
                  style={[styles.button, styles.cancelButton]}
                  onPress={() => {
                    setIsEditing(false)
                    setEditedTitle(task.title)
                    setEditedDescription(task.description || '')
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.button, styles.saveButton]}
                  onPress={handleUpdate}
                >
                  <Text style={styles.saveButtonText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity onPress={() => setIsEditing(true)} style={styles.viewSection}>
              <View style={styles.titleContainer}>
                <Text style={styles.title}>{task.title}</Text>
                <Icon name="edit" size={20} color="#007AFF" />
              </View>
              {task.description ? (
                <Text style={styles.description}>{task.description}</Text>
              ) : (
                <Text style={styles.noDescription}>No description added</Text>
              )}
            </TouchableOpacity>
          )}

          {/* Categories Display */}
          {task.categories && task.categories.length > 0 && (
            <View style={styles.categoriesSection}>
              <Text style={styles.sectionLabel}>Categories</Text>
              <View style={styles.categoriesContainer}>
                {task.categories.map((category) => (
                  <View
                    key={category.id}
                    style={[
                      styles.categoryPill,
                      { backgroundColor: category.color || '#007AFF' }
                    ]}
                  >
                    <Text style={styles.categoryPillText}>{category.name}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          <View style={styles.metadata}>
            <View style={styles.metaItem}>
              <Icon name="access-time" size={20} color="#666" />
              <Text style={styles.metaText}>
                Created: {new Date(task.created_at).toLocaleDateString()}
              </Text>
            </View>
            {task.due_date && (
              <View style={styles.metaItem}>
                <Icon name="event" size={20} color="#666" />
                <Text style={styles.metaText}>
                  Due: {new Date(task.due_date).toLocaleDateString()}
                </Text>
              </View>
            )}
            <View style={styles.metaItem}>
              <Icon name="update" size={20} color="#666" />
              <Text style={styles.metaText}>
                Updated: {new Date(task.updated_at).toLocaleDateString()}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <ShareTaskModal
        visible={shareModalVisible}
        onClose={() => setShareModalVisible(false)}
        taskId={task.id}
        taskTitle={task.title}
        onShared={loadTask}
      />
    </>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 16,
  },
  backButton: {
    padding: 8,
  },
  shareButton: {
    padding: 8,
  },
  deleteButton: {
    padding: 8,
  },
  content: {
    padding: 16,
  },
  statusSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 4,
  },
  statusText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
    marginRight: 4,
  },
  statusEditIcon: {
    marginLeft: 4,
  },
  tapHint: {
    fontSize: 12,
    color: '#666',
  },
  viewSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  titleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  description: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
  },
  noDescription: {
    fontSize: 16,
    color: '#999',
    fontStyle: 'italic',
  },
  editSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  titleInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  descriptionInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 100,
    marginBottom: 16,
  },
  editButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  button: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f5f5f5',
  },
  saveButton: {
    backgroundColor: '#007AFF',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  categoriesSection: {
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  categoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  categoryPillText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  metadata: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  metaText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 12,
  },
})