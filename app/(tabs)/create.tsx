import React, { useState } from 'react'
import {
  View,
  StyleSheet,
  Alert,
} from 'react-native'
import { router } from 'expo-router'
import TaskForm from '../../components/TaskForm'
import { taskService } from '../../lib/task'
import { Task } from '../../types' 

export default function CreateScreen() {
  const [visible, setVisible] = useState(true)

  const handleSubmit = async (taskData: Partial<Task> & { categoryIds?: number[] }) => {
    try {
      await taskService.createTask(taskData)
      Alert.alert('Success', 'Task created successfully!')
      router.push('/(tabs)')
    } catch (error: any) {
      Alert.alert('Error', 'Failed to create task: ' + error.message)
    }
  }

  const handleClose = () => {
    router.push('/(tabs)')
  }

  return (
    <View style={styles.container}>
      <TaskForm
        visible={visible}
        onClose={handleClose}
        onSubmit={handleSubmit}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
})