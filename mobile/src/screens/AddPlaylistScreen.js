import React, { useState } from 'react';
import { ScrollView, StyleSheet, Alert } from 'react-native';
import { Input, Button, Text } from '@ui-kitten/components';
import { YStack } from 'tamagui';
import { playlistsAPI } from '../services/api';

const AddPlaylistScreen = ({ navigation }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('Помилка', 'Введіть назву плейлиста');
      return;
    }

    setLoading(true);
    try {
      await playlistsAPI.create({
        name: name.trim(),
        description: description.trim() || undefined,
      });
      navigation.goBack();
    } catch (error) {
      console.error('Error creating playlist:', error);
      const errorMessage = error.response?.data?.error || 
                          error.response?.data?.detail || 
                          'Помилка при створенні плейлиста';
      Alert.alert('Помилка', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <YStack space="$4" padding="$4">
        <Input
          label="Назва плейлиста *"
          placeholder="Введіть назву плейлиста"
          value={name}
          onChangeText={setName}
          size="large"
          style={styles.input}
        />
        <Input
          label="Опис"
          placeholder="Введіть опис плейлиста (необов'язково)"
          value={description}
          onChangeText={setDescription}
          multiline
          textStyle={{ minHeight: 80 }}
          size="large"
          style={styles.input}
        />
        <Button
          size="large"
          onPress={handleSubmit}
          disabled={loading}
          style={styles.button}
          appearance="filled"
        >
          {loading ? 'Створення...' : 'Створити плейлист'}
        </Button>
      </YStack>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  input: {
    marginBottom: 8,
  },
  button: {
    marginTop: 8,
  },
});

export default AddPlaylistScreen;
