import React from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native'
import Icon from 'react-native-vector-icons/MaterialIcons'
import { Task } from '../types'

type Props = {
   task: Task 
  onPress: (task: Task) => void
  onDelete: (taskId: number) => void
  onStatusChange: (taskId: number, status: string) => void
}

export default function TaskCard({ task, onPress, onDelete, onStatusChange }: Props) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return '#4CAF50'
      case 'in_progress': return '#FF9800'
      default: return '#9E9E9E'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return 'check-circle'
      case 'in_progress': return 'pending'
      default: return 'radio-button-unchecked'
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
          onPress: () => onDelete(task.id)
        }
      ]
    )
  }

  const handleStatusPress = () => {
    const nextStatus = task.status === 'pending' 
      ? 'in_progress' 
      : task.status === 'in_progress' 
      ? 'completed' 
      : 'pending'
    
    onStatusChange(task.id, nextStatus)
  }

  return (
    <TouchableOpacity 
      style={styles.container} 
      onPress={() => onPress(task)}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleStatusPress}>
            <Icon 
              name={getStatusIcon(task.status)} 
              size={24} 
              color={getStatusColor(task.status)} 
            />
          </TouchableOpacity>
          <Text style={styles.title} numberOfLines={1}>
            {task.title}
          </Text>
          <TouchableOpacity onPress={handleDelete}>
            <Icon name="delete-outline" size={24} color="#FF3B30" />
          </TouchableOpacity>
        </View>

        {task.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {task.description}
          </Text>
        ) : null}

        {/* Shared indicator */}
{(task as any).shared && (
  <View style={styles.sharedIndicator}>
    <Icon name="people" size={14} color="#007AFF" />
    <Text style={styles.sharedText}>Shared</Text>
  </View>
)}

        {/* 👇 NEW: Display categories */}
        {task.categories && task.categories.length > 0 && (
          <View style={styles.categoriesContainer}>
            {task.categories.map((category) => (
              <View
                key={category.id}
                style={[
                  styles.categoryPill,
                  { backgroundColor: category.color }
                ]}
              >
                <Text style={styles.categoryPillText}>
                  {category.name}
                </Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.footer}>
          {task.due_date && (
            <View style={styles.metaItem}>
              <Icon name="event" size={16} color="#666" />
              <Text style={styles.metaText}>
                {new Date(task.due_date).toLocaleDateString()}
              </Text>
            </View>
          )}
          <View style={styles.metaItem}>
            <Icon name="access-time" size={16} color="#666" />
            <Text style={styles.metaText}>
              {new Date(task.created_at).toLocaleDateString()}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  )
}

// 👇 Update styles
const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginHorizontal: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  content: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 12,
    color: '#333',
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
    marginLeft: 36,
  },
  // 👇 NEW: Categories styles
  categoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginLeft: 36,
    marginBottom: 12,
    gap: 6,
  },
  categoryPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryPillText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  sharedIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E8F0FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 36,
    marginBottom: 8,
  },
  sharedText: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    marginLeft: 36,
    gap: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: '#666',
  },
})