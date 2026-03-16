import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Alert,
  FlatList,
  ActivityIndicator,
} from 'react-native'
import Icon from 'react-native-vector-icons/MaterialIcons'
import { supabase } from '../lib/supabase'
import { taskService } from '../lib/task'

type Props = {
  visible: boolean
  onClose: () => void
  taskId: number
  taskTitle: string
  onShared: () => void
}

type SharedUser = {
  id: string
  email: string
  full_name: string
  permission: 'view' | 'edit'
}

export default function ShareTaskModal({ visible, onClose, taskId, taskTitle, onShared }: Props) {
  const [email, setEmail] = useState('')
  const [permission, setPermission] = useState<'view' | 'edit'>('view')
  const [loading, setLoading] = useState(false)
  const [sharedUsers, setSharedUsers] = useState<SharedUser[]>([])
  const [loadingShared, setLoadingShared] = useState(true)

  useEffect(() => {
    if (visible) {
      loadSharedUsers()
    }
  }, [visible])

  const loadSharedUsers = async () => {
    setLoadingShared(true)
    try {
      const { data: sharedData, error: sharedError } = await supabase
        .from('shared_tasks')
        .select('permission, shared_with_user_id')
        .eq('task_id', taskId)

      if (sharedError) throw sharedError

      const userIds = (sharedData || []).map((item: any) => item.shared_with_user_id)
      if (userIds.length === 0) {
        setSharedUsers([])
        return
      }

      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .in('id', userIds)

      if (profilesError) throw profilesError

      const users = (sharedData || []).map((item: any) => {
        const profile = (profiles || []).find((p: any) => p.id === item.shared_with_user_id)
        return {
          id: item.shared_with_user_id,
          email: profile?.email || '',
          full_name: profile?.full_name || 'Unknown',
          permission: item.permission
        }
      })

      setSharedUsers(users)
    } catch (error: any) {
      console.error('Error loading shared users:', error)
    } finally {
      setLoadingShared(false)
    }
  }

  const handleShare = async () => {
    if (!email.trim()) {
      Alert.alert('Error', 'Please enter an email address')
      return
    }

    setLoading(true)
    try {
      // First find the user by email
      const { data: users, error: userError } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .eq('email', email.trim())

      if (userError) throw userError

      if (!users || users.length === 0) {
        Alert.alert('Error', 'No user found with this email')
        return
      }

      const targetUser = users[0]

      // Check if already shared
      if (sharedUsers.some(u => u.id === targetUser.id)) {
        Alert.alert('Error', 'Task already shared with this user')
        return
      }

      // Share the task
      await taskService.shareTask(taskId, targetUser.id, permission)
      
      Alert.alert('Success', `Task shared with ${targetUser.email}`)
      setEmail('')
      await loadSharedUsers()
      onShared()
    } catch (error: any) {
      Alert.alert('Error', error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveShare = async (userId: string) => {
    Alert.alert(
      'Remove Access',
      'Are you sure you want to remove this user?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('shared_tasks')
                .delete()
                .eq('task_id', taskId)
                .eq('shared_with_user_id', userId)

              if (error) throw error

              await loadSharedUsers()
              onShared()
            } catch (error: any) {
              Alert.alert('Error', error.message)
            }
          }
        }
      ]
    )
  }

  const renderSharedUser = ({ item }: { item: SharedUser }) => (
    <View style={styles.userRow}>
      <View style={styles.userInfo}>
        <Text style={styles.userName}>{item.full_name}</Text>
        <Text style={styles.userEmail}>{item.email}</Text>
        <View style={[
          styles.permissionBadge,
          item.permission === 'edit' ? styles.editBadge : styles.viewBadge
        ]}>
          <Text style={styles.permissionText}>
            {item.permission === 'edit' ? 'Can Edit' : 'Can View'}
          </Text>
        </View>
      </View>
      <TouchableOpacity 
        onPress={() => handleRemoveShare(item.id)}
        style={styles.removeButton}
      >
        <Icon name="close" size={20} color="#FF3B30" />
      </TouchableOpacity>
    </View>
  )

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Share Task</Text>
            <TouchableOpacity onPress={onClose}>
              <Icon name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>

          <Text style={styles.taskTitleText}>"{taskTitle}"</Text>

          <View style={styles.shareSection}>
            <Text style={styles.sectionTitle}>Share with someone</Text>
            
            <TextInput
              style={styles.input}
              placeholder="Email address"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />

            <View style={styles.permissionSelector}>
              <TouchableOpacity
                style={[
                  styles.permissionOption,
                  permission === 'view' && styles.permissionOptionActive
                ]}
                onPress={() => setPermission('view')}
              >
                <Icon 
                  name="visibility" 
                  size={20} 
                  color={permission === 'view' ? '#007AFF' : '#666'} 
                />
                <Text style={[
                  styles.permissionOptionText,
                  permission === 'view' && styles.permissionOptionTextActive
                ]}>
                  Can View
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.permissionOption,
                  permission === 'edit' && styles.permissionOptionActive
                ]}
                onPress={() => setPermission('edit')}
              >
                <Icon 
                  name="edit" 
                  size={20} 
                  color={permission === 'edit' ? '#007AFF' : '#666'} 
                />
                <Text style={[
                  styles.permissionOptionText,
                  permission === 'edit' && styles.permissionOptionTextActive
                ]}>
                  Can Edit
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity 
              style={[styles.shareButton, loading && styles.shareButtonDisabled]}
              onPress={handleShare}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.shareButtonText}>Share Task</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.sharedSection}>
            <Text style={styles.sectionTitle}>Shared with</Text>
            
            {loadingShared ? (
              <ActivityIndicator style={styles.loader} />
            ) : sharedUsers.length > 0 ? (
              <FlatList
                data={sharedUsers}
                renderItem={renderSharedUser}
                keyExtractor={(item) => item.id}
                style={styles.userList}
              />
            ) : (
              <Text style={styles.emptyText}>
                Not shared with anyone yet
              </Text>
            )}
          </View>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  taskTitleText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
    fontStyle: 'italic',
  },
  shareSection: {
    marginBottom: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 15,
  },
  permissionSelector: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 15,
  },
  permissionOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
  },
  permissionOptionActive: {
    borderColor: '#007AFF',
    backgroundColor: '#f0f8ff',
  },
  permissionOptionText: {
    fontSize: 14,
    color: '#666',
  },
  permissionOptionTextActive: {
    color: '#007AFF',
    fontWeight: '600',
  },
  shareButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  shareButtonDisabled: {
    opacity: 0.5,
  },
  shareButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  sharedSection: {
    flex: 1,
  },
  loader: {
    marginTop: 20,
  },
  userList: {
    maxHeight: 300,
  },
  userRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  userEmail: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  permissionBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  editBadge: {
    backgroundColor: '#e3f2fd',
  },
  viewBadge: {
    backgroundColor: '#f5f5f5',
  },
  permissionText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
  },
  removeButton: {
    padding: 8,
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    fontSize: 16,
    marginTop: 20,
  },
})