import React, { useState, useEffect } from 'react';
import { ScrollView, StyleSheet, Alert, Platform } from 'react-native';
import { Input, Button, Text, Spinner } from '@ui-kitten/components';
import { YStack } from 'tamagui';
import { playlistsAPI } from '../services/api';

const EditPlaylistScreen = ({ route, navigation }) => {
  const { playlistId, playlist: initialPlaylist } = route.params;
  const [name, setName] = useState(initialPlaylist?.name || '');
  const [description, setDescription] = useState(initialPlaylist?.description || '');
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(!initialPlaylist);

  useEffect(() => {
    if (loadingData) {
      loadPlaylist();
    }
  }, []);

  const loadPlaylist = async () => {
    try {
      const response = await playlistsAPI.get(playlistId);
      const playlist = response.data;
      setName(playlist.name || '');
      setDescription(playlist.description || '');
    } catch (error) {
      console.error('Error loading playlist:', error);
      const errorMessage = error.response?.data?.detail || 
                          error.response?.data?.error || 
                          'Помилка при завантаженні плейлиста';
      if (Platform.OS === 'web') {
        alert(`Помилка: ${errorMessage}`);
      } else {
        Alert.alert('Помилка', errorMessage);
      }
      navigation.goBack();
    } finally {
      setLoadingData(false);
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      if (Platform.OS === 'web') {
        alert('Введіть назву плейлиста');
      } else {
        Alert.alert('Помилка', 'Введіть назву плейлиста');
      }
      return;
    }

    setLoading(true);
    try {
      await playlistsAPI.update(playlistId, {
        name: name.trim(),
        description: description.trim() || undefined,
      });
      if (Platform.OS === 'web') {
        alert('Плейлист оновлено');
      } else {
        Alert.alert('Успіх', 'Плейлист оновлено');
      }
      navigation.goBack();
    } catch (error) {
      console.error('Error updating playlist:', error);
      const errorMessage = error.response?.data?.error || 
                          error.response?.data?.detail || 
                          'Помилка при оновленні плейлиста';
      if (Platform.OS === 'web') {
        alert(`Помилка: ${errorMessage}`);
      } else {
        Alert.alert('Помилка', errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  if (loadingData) {
    return (
      <YStack flex={1} justifyContent="center" alignItems="center">
        <Spinner size="large" />
        <Text category="s1" appearance="hint" style={{ marginTop: 16 }}>
          Завантаження...
        </Text>
      </YStack>
    );
  }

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
          {loading ? 'Збереження...' : 'Зберегти зміни'}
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

export default EditPlaylistScreen;
