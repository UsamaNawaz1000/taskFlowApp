import React, { useState, useEffect, useCallback } from 'react'
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
} from 'react-native'
import { useFocusEffect, router } from 'expo-router'
import Icon from 'react-native-vector-icons/MaterialIcons'
import TaskCard from '../../components/TaskCard'
import { taskService } from '../../lib/task'
import { Task } from '../../types'

export default function HomeScreen() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [sharedTasks, setSharedTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [showShared, setShowShared] = useState(false)

  const [searchQuery, setSearchQuery] = useState('')
const [filterModalVisible, setFilterModalVisible] = useState(false)
const [statusFilter, setStatusFilter] = useState<string | null>(null)
const [sortBy, setSortBy] = useState<'created_at' | 'due_date' | 'title'>('created_at')
const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

// Add this filtered tasks computation
const getFilteredTasks = () => {
  let filtered = [...tasks]
  
  // Apply search
  if (searchQuery) {
    filtered = filtered.filter(task => 
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (task.description?.toLowerCase() || '').includes(searchQuery.toLowerCase())
    )
  }
  
  // Apply status filter
  if (statusFilter) {
    filtered = filtered.filter(task => task.status === statusFilter)
  }
  
  // Apply sorting
  filtered.sort((a, b) => {
    let aValue: any = a[sortBy]
    let bValue: any = b[sortBy]

    if (sortBy === 'due_date' && !aValue) aValue = '9999-12-31'
    if (sortBy === 'due_date' && !bValue) bValue = '9999-12-31'
    
    if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1
    if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1
    return 0
  })
  
  return filtered
}
  // Add this filter modal component
const FilterModal = () => (
  <Modal
    visible={filterModalVisible}
    transparent={true}
    animationType="slide"
    onRequestClose={() => setFilterModalVisible(false)}
  >
    <View style={styles.modalOverlay}>
      <View style={styles.modalContent}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Filter & Sort</Text>
          <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
            <Icon name="close" size={24} color="#666" />
          </TouchableOpacity>
        </View>

        <Text style={styles.filterLabel}>Status</Text>
        <View style={styles.filterOptions}>
          {['all', 'pending', 'in_progress', 'completed'].map((status) => (
            <TouchableOpacity
              key={status}
              style={[
                styles.filterChip,
                (statusFilter === status || (status === 'all' && !statusFilter)) && styles.filterChipActive
              ]}
              onPress={() => {
                setStatusFilter(status === 'all' ? null : status)
              }}
            >
              <Text style={[
                styles.filterChipText,
                (statusFilter === status || (status === 'all' && !statusFilter)) && styles.filterChipTextActive
              ]}>
                {status.replace('_', ' ').toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.filterLabel}>Sort By</Text>
        {[
          { value: 'created_at', label: 'Created Date' },
          { value: 'due_date', label: 'Due Date' },
          { value: 'title', label: 'Title' }
        ].map((option) => (
          <TouchableOpacity
            key={option.value}
            style={styles.sortOption}
            onPress={() => {
              if (sortBy === option.value) {
                setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
              } else {
                setSortBy(option.value as any)
                setSortOrder('asc')
              }
            }}
          >
            <Text style={styles.sortOptionText}>{option.label}</Text>
            {sortBy === option.value && (
              <Icon 
                name={sortOrder === 'asc' ? 'arrow-upward' : 'arrow-downward'} 
                size={20} 
                color="#007AFF" 
              />
            )}
          </TouchableOpacity>
        ))}

        <TouchableOpacity 
          style={styles.resetButton}
          onPress={() => {
            setStatusFilter(null)
            setSortBy('created_at')
            setSortOrder('desc')
            setFilterModalVisible(false)
          }}
        >
          <Text style={styles.resetButtonText}>Reset Filters</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
)

  const loadTasks = async () => {
    try {
      console.log('Loading tasks...')
      
      // Use the simple method first
      const myTasks = await taskService.getTasks()
      setTasks(myTasks)
      
      // Load shared tasks
      const shared = await taskService.getSharedTasks()
      setSharedTasks(shared)
      
      console.log('Tasks loaded:', myTasks.length, 'shared:', shared.length)
    } catch (error: any) {
      console.error('Error loading tasks:', error)
      Alert.alert('Error', 'Failed to load tasks: ' + error.message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    console.log('Setting up real-time subscription...')
    
    const subscription = taskService.subscribeToTasks((payload) => {
      console.log('🔴 Real-time update received:', payload)
      loadTasks() // Simple: just reload all tasks
    })

    return () => {
      console.log('Cleaning up real-time subscription...')
      subscription.unsubscribe()
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      console.log('Screen focused, loading tasks...')
      loadTasks()
    }, [])
  )

  const handleRefresh = () => {
    setRefreshing(true)
    loadTasks()
  }

  const handleTaskPress = (task: Task) => {
  router.push(`../task/${task.id}`)
  }

  const handleDeleteTask = async (taskId: number) => {
    try {
      await taskService.deleteTask(taskId)
      setTasks(tasks.filter(t => t.id !== taskId))
    } catch (error: any) {
      Alert.alert('Error', 'Failed to delete task: ' + error.message)
    }
  }

  // Add this new function for filtering shared tasks
const getFilteredSharedTasks = () => {
  let filtered = [...sharedTasks]
  
  // Apply search
  if (searchQuery) {
    filtered = filtered.filter(task => 
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (task.description?.toLowerCase() || '').includes(searchQuery.toLowerCase())
    )
  }
  
  // Apply status filter
  if (statusFilter) {
    filtered = filtered.filter(task => task.status === statusFilter)
  }
  
  // Apply sorting
  filtered.sort((a, b) => {
    let aValue: any = a[sortBy]
    let bValue: any = b[sortBy]

    if (sortBy === 'due_date' && !aValue) aValue = '9999-12-31'
    if (sortBy === 'due_date' && !bValue) bValue = '9999-12-31'
    
    if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1
    if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1
    return 0
  })
  
  return filtered
}

  const handleStatusChange = async (taskId: number, newStatus: string) => {
    try {
      await taskService.updateTask(taskId, { status: newStatus as any })
      setTasks(tasks.map(t => 
        t.id === taskId ? { ...t, status: newStatus as any } : t
      ))
    } catch (error: any) {
      Alert.alert('Error', 'Failed to update task: ' + error.message)
    }
  }

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Icon name="assignment" size={64} color="#ccc" />
      <Text style={styles.emptyTitle}>No Tasks Yet</Text>
      <Text style={styles.emptyText}>
        Tap the + button to create your first task
      </Text>
    </View>
  )

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    )
  }

  const currentTasks = showShared ? sharedTasks : tasks

  return (
  <View style={styles.container}>
    <View style={styles.header}>
      <TouchableOpacity 
        style={[styles.tab, !showShared && styles.activeTab]}
        onPress={() => setShowShared(false)}
      >
        <Text style={[styles.tabText, !showShared && styles.activeTabText]}>
          My Tasks ({tasks.length})
        </Text>
      </TouchableOpacity>
      <TouchableOpacity 
        style={[styles.tab, showShared && styles.activeTab]}
        onPress={() => setShowShared(true)}
      >
        <Text style={[styles.tabText, showShared && styles.activeTabText]}>
          Shared ({sharedTasks.length})
        </Text>
      </TouchableOpacity>
    </View>

    <View style={styles.searchContainer}>
      <Icon name="search" size={20} color="#999" style={styles.searchIcon} />
      <TextInput
        style={styles.searchInput}
        placeholder="Search tasks..."
        value={searchQuery}
        onChangeText={setSearchQuery}
      />
      <TouchableOpacity 
        style={styles.filterButton}
        onPress={() => setFilterModalVisible(true)}
      >
        <Icon 
          name="filter-list" 
          size={24} 
          color={statusFilter || sortBy !== 'created_at' ? '#007AFF' : '#999'} 
        />
      </TouchableOpacity>
    </View>

    <FilterModal />

    <FlatList
      data={showShared ? getFilteredSharedTasks() : getFilteredTasks()} // 👈 FIXED: Different data based on tab
      keyExtractor={(item) => item.id.toString()}
      renderItem={({ item }) => (
        <TaskCard
          task={item}
          onPress={handleTaskPress}
          onDelete={handleDeleteTask}
          onStatusChange={handleStatusChange}
        />
      )}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
      ListEmptyComponent={renderEmptyState}
      contentContainerStyle={styles.listContent}
    />
  </View>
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
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#007AFF',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeTabText: {
    color: '#fff',
  },
  listContent: {
    flexGrow: 1,
    paddingVertical: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    marginTop: 100,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 16,
    marginTop: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
  },
  filterButton: {
    padding: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
    marginTop: 16,
  },
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  filterChipActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  filterChipText: {
    fontSize: 14,
    color: '#666',
  },
  filterChipTextActive: {
    color: '#fff',
  },
  sortOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sortOptionText: {
    fontSize: 16,
    color: '#333',
  },
  resetButton: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    alignItems: 'center',
  },
  resetButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
})