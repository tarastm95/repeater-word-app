import React, { useState, useEffect } from 'react';
import { FlatList, StyleSheet, Alert, Platform } from 'react-native';
import { Card, Text, Button, Icon } from '@ui-kitten/components';
import { YStack, XStack } from 'tamagui';
import { View } from 'react-native';
import { playlistsAPI } from '../services/api';

const PlaylistDetailScreen = ({ route, navigation }) => {
  const { playlistId } = route.params;
  const [playlist, setPlaylist] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadPlaylist();
  }, []);

  const loadPlaylist = async () => {
    setLoading(true);
    try {
      const response = await playlistsAPI.get(playlistId);
      setPlaylist(response.data);
    } catch (error) {
      console.error('Error loading playlist:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePlay = async () => {
    try {
      const response = await playlistsAPI.getQueue(playlistId, { limit: 100 });
      navigation.navigate('Player', { 
        queue: response.data,
        delay: 2,
        autoPlay: false
      });
    } catch (error) {
      console.error('Error getting queue:', error);
    }
  };

  const handleAddWords = () => {
    navigation.navigate('AddWordsToPlaylist', { playlistId });
  };

  const handleDeleteItem = async (itemId, wordText) => {
    const confirmMessage = `Видалити слово "${wordText}" з плейлиста?`;
    
    let confirmed = false;
    if (Platform.OS === 'web') {
      confirmed = window.confirm(confirmMessage);
    } else {
      confirmed = await new Promise((resolve) => {
        Alert.alert(
          'Видалити слово',
          confirmMessage,
          [
            { text: 'Скасувати', style: 'cancel', onPress: () => resolve(false) },
            { text: 'Видалити', style: 'destructive', onPress: () => resolve(true) },
          ]
        );
      });
    }

    if (confirmed) {
      try {
        await playlistsAPI.deleteItem(playlistId, itemId);
        loadPlaylist();
      } catch (error) {
        console.error('Error deleting item:', error);
        const errorMessage = error.response?.data?.error || 
                           error.response?.data?.detail || 
                           'Помилка при видаленні слова';
        if (Platform.OS === 'web') {
          alert(`Помилка: ${errorMessage}`);
        } else {
          Alert.alert('Помилка', errorMessage);
        }
      }
    }
  };

  const renderItem = ({ item }) => (
    <Card style={styles.card} appearance="filled">
      <XStack space="$3" alignItems="center" padding="$3">
        <YStack flex={1} space="$1">
          <Text category="s1">{item.word.en_text}</Text>
          <Text category="c1" appearance="hint" style={styles.translation}>
            {item.word.uk_text}
          </Text>
        </YStack>
        <Button
          appearance="ghost"
          status="danger"
          accessoryLeft={(props) => <Icon {...props} name="trash-2-outline" />}
          onPress={() => handleDeleteItem(item.id, item.word.en_text)}
          size="small"
        />
      </XStack>
    </Card>
  );

  if (!playlist) {
    return null;
  }

  const renderFAB = () => (
    <Button
      style={styles.fab}
      status="primary"
      accessoryLeft={(props) => <Icon {...props} name="plus-outline" />}
      onPress={handleAddWords}
      size="large"
    >
      Додати слова
    </Button>
  );

  return (
    <YStack flex={1} backgroundColor="$background" padding="$4">
      <Card style={styles.headerCard} appearance="filled">
        <YStack space="$3" padding="$3">
          <Text category="h5">{playlist.name}</Text>
          <Text category="s1" appearance="hint" style={styles.description}>
            {playlist.description || 'Без опису'}
          </Text>
          <Button
            size="large"
            onPress={handlePlay}
            style={styles.playButton}
            accessoryLeft={(props) => <Icon {...props} name="play-circle-outline" />}
            appearance="filled"
            status="success"
          >
            Відтворити
          </Button>
        </YStack>
      </Card>
      <FlatList
        data={playlist.items || []}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        refreshing={loading}
        onRefresh={loadPlaylist}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <YStack space="$2" padding="$8" alignItems="center">
            <Text category="h6">Плейлист порожній</Text>
            <Text category="s1" appearance="hint" style={styles.emptyHint}>
              Натисніть кнопку "+" щоб додати слова
            </Text>
          </YStack>
        }
      />
      <View style={styles.fabContainer}>
        {renderFAB()}
      </View>
    </YStack>
  );
};

const styles = StyleSheet.create({
  headerCard: {
    marginBottom: 16,
    borderRadius: 16,
  },
  description: {
    marginTop: 4,
  },
  playButton: {
    marginTop: 8,
  },
  card: {
    marginBottom: 12,
    borderRadius: 16,
  },
  translation: {
    marginTop: 4,
  },
  emptyHint: {
    textAlign: 'center',
  },
  listContent: {
    paddingBottom: 80,
  },
  fabContainer: {
    position: 'absolute',
    right: 16,
    bottom: 16,
  },
  fab: {
    borderRadius: 28,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
});

export default PlaylistDetailScreen;
