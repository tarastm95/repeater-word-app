import React, { useState, useEffect } from 'react';
import { FlatList, StyleSheet, Alert, View } from 'react-native';
import { Card, Text, Button, Input, Icon, CheckBox } from '@ui-kitten/components';
import { YStack, XStack } from 'tamagui';
import { wordsAPI, playlistsAPI } from '../services/api';

const AddWordsToPlaylistScreen = ({ route, navigation }) => {
  const { playlistId } = route.params;
  const [words, setWords] = useState([]);
  const [selectedWords, setSelectedWords] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadWords();
  }, []);

  const loadWords = async () => {
    setLoading(true);
    try {
      const response = await wordsAPI.list({ search: searchQuery });
      const wordsData = response.data.results || response.data || [];
      
      const playlistResponse = await playlistsAPI.getItems(playlistId);
      const existingWordIds = new Set(
        (playlistResponse.data.results || playlistResponse.data || []).map(item => item.word.id)
      );
      
      setWords(wordsData);
      const existingSelected = new Set();
      wordsData.forEach(word => {
        if (existingWordIds.has(word.id)) {
          existingSelected.add(word.id);
        }
      });
      setSelectedWords(existingSelected);
    } catch (error) {
      console.error('Error loading words:', error);
      Alert.alert('Помилка', 'Не вдалося завантажити слова');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    loadWords();
  };

  const toggleWordSelection = (wordId) => {
    setSelectedWords((prevSelected) => {
      const newSelected = new Set(prevSelected);
      if (newSelected.has(wordId)) {
        newSelected.delete(wordId);
      } else {
        newSelected.add(wordId);
      }
      return newSelected;
    });
  };

  const handleAddWords = async () => {
    if (selectedWords.size === 0) {
      Alert.alert('Увага', 'Виберіть хоча б одне слово');
      return;
    }

    setAdding(true);
    try {
      const playlistResponse = await playlistsAPI.getItems(playlistId);
      const existingWordIds = new Set(
        (playlistResponse.data.results || playlistResponse.data || []).map(item => item.word.id)
      );
      
      const wordIdsToAdd = Array.from(selectedWords).filter(id => !existingWordIds.has(id));
      
      if (wordIdsToAdd.length === 0) {
        Alert.alert('Увага', 'Всі вибрані слова вже є в плейлисті');
        setAdding(false);
        return;
      }

      console.log('📝 Adding words to playlist:', wordIdsToAdd);
      await playlistsAPI.addItem(playlistId, wordIdsToAdd);
      
      Alert.alert(
        'Успіх',
        `Додано ${wordIdsToAdd.length} ${wordIdsToAdd.length === 1 ? 'слово' : 'слів'}`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      console.error('Error adding words:', error);
      const errorMessage = error.response?.data?.error || 
                          error.response?.data?.detail || 
                          'Не вдалося додати слова до плейлиста';
      Alert.alert('Помилка', errorMessage);
    } finally {
      setAdding(false);
    }
  };

  const renderSearchIcon = (props) => (
    <Icon {...props} name="search-outline" />
  );

  const renderWord = ({ item }) => {
    const isSelected = selectedWords.has(item.id);

    return (
      <Card
        style={[styles.card, isSelected && styles.selectedCard]}
        appearance="filled"
        onPress={() => toggleWordSelection(item.id)}
      >
        <XStack space="$3" alignItems="center" padding="$3">
          <YStack flex={1} space="$1">
            <Text category="s1">{item.en_text}</Text>
            <Text category="c1" appearance="hint" style={styles.translation}>
              {item.uk_text || 'Переклад генерується...'}
            </Text>
          </YStack>
          <CheckBox
            checked={isSelected}
            onChange={() => toggleWordSelection(item.id)}
          />
        </XStack>
      </Card>
    );
  };

  const renderFAB = () => (
    <Button
      style={styles.fab}
      status="primary"
      accessoryLeft={(props) => <Icon {...props} name="checkmark-outline" />}
      onPress={handleAddWords}
      disabled={adding}
      size="large"
    >
      {adding ? 'Додавання...' : `Додати (${selectedWords.size})`}
    </Button>
  );

  return (
    <YStack flex={1} backgroundColor="$background" padding="$4">
      <Input
        placeholder="Пошук слів..."
        value={searchQuery}
        onChangeText={handleSearch}
        accessoryLeft={renderSearchIcon}
        style={styles.searchbar}
        size="large"
      />
      <FlatList
        data={words}
        renderItem={renderWord}
        keyExtractor={(item) => item.id.toString()}
        refreshing={loading}
        onRefresh={loadWords}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <YStack space="$2" padding="$8" alignItems="center">
            <Text category="h6">Немає слів</Text>
          </YStack>
        }
      />
      {selectedWords.size > 0 && (
        <View style={styles.fabContainer}>
          {renderFAB()}
        </View>
      )}
    </YStack>
  );
};

const styles = StyleSheet.create({
  searchbar: {
    marginBottom: 16,
  },
  card: {
    marginBottom: 12,
    borderRadius: 16,
  },
  selectedCard: {
    borderColor: '#5B6BF8',
    borderWidth: 2,
  },
  translation: {
    marginTop: 4,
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

export default AddWordsToPlaylistScreen;
